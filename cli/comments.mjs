const ESCAPE = String.raw`\\(?:\r\n|[^])`;
const STRING = String.raw`"(?:${ESCAPE}|[^"\\\n])*"?|'(?:${ESCAPE}|[^'\\\n])*'?`;
const CSS_BLOCK = String.raw`\/\*[\s\S]*?(?:\*\/|$)`;
const CSS_OTHER = String.raw`${STRING}|url\(\s*(?!["'\s])(?:\\[^]|[^)\\])*\)|\\[\s\S]`;
export const CSS_TOKEN = new RegExp(`${CSS_OTHER}|[^]`, "gi");
const CSS = new RegExp(`(${CSS_BLOCK})|${CSS_OTHER}`, "gi");
const SCSS = new RegExp(`(${CSS_BLOCK}|\\/\\/.*)|${CSS_OTHER}`, "gi");
const TEX =
  /(%.*)|\\verb\*?([^\w\s*]).*?\2|\\(?:url|href|path)\s*\{[^{}\n]*\}|\\[\s\S]/g;
const BRACED = String.raw`(?<=\{\s*)\/\*[\s\S]*?\*\/(?=\s*\})`;
const ATTRIBUTES = String.raw`(?:"[^"]*"|'[^']*'|[^>"'])*`;
const TAGS = String.raw`<(script|style)\b(${ATTRIBUTES})>([\s\S]*?)<\/\2\s*>|<[a-z]${ATTRIBUTES}>`;
const HTML = new RegExp(String.raw`(<!--[\s\S]*?-->)|${TAGS}`, "gi");
const TEMPLATE = new RegExp(
  String.raw`(<!--[\s\S]*?-->|${BRACED})|${TAGS}`,
  "gi",
);
const FENCE = String.raw`^[ \t]*(?<fence>${"```"}+|~~~+)[\s\S]*?^[ \t]*\k<fence>`;
const SPAN =
  "(?<!`)(?<ticks>`+)(?!`)(?:(?!\\n\\s*\\n)[^])*?(?<!`)\\k<ticks>(?!`)";
const ESM = String.raw`^(?:import|export)\s(?:[^\n]*\S[^\n]*\n?)*`;
const MDX = new RegExp(
  String.raw`(?<dropped>${FENCE}|${BRACED})|(?<span>${SPAN})|(?<esm>${ESM})|\\[^]|[{}]`,
  "gm",
);

const newlines = (text) => text.replace(/[^\n]+/g, "");
const dropFirstGroup = (pattern) => (text) =>
  text.replace(pattern, (token, comment) =>
    comment ? newlines(comment) : token,
  );

const css = dropFirstGroup(CSS);
const scss = dropFirstGroup(SCSS);
const tex = dropFirstGroup(TEX);

const markup = (pattern) => (text) =>
  text.replace(pattern, (token, comment, element, attributes, content) => {
    if (comment) return newlines(comment);
    if (!content) return token;
    const styles = /\blang=["']?(?:s[ac]ss|less)/i.test(attributes)
      ? scss
      : css;
    const strip = element.toLowerCase() === "script" ? js : styles;
    const start = token.lastIndexOf(content);
    return (
      token.slice(0, start) +
      strip(content) +
      token.slice(start + content.length)
    );
  });

const html = markup(HTML);
const template = markup(TEMPLATE);
const FRONTMATTER = /^\s*---\r?\n[\s\S]*?\n---/;
const astro = (text) => {
  const head = text.match(FRONTMATTER)?.[0] ?? "";
  return js(head) + template(text.slice(head.length));
};

const count = (text, character) => text.split(character).length - 1;

function mdx(text) {
  let depth = 0;
  return text.replace(MDX, (token, ...rest) => {
    const { dropped, span, esm } = rest.at(-1);
    if (dropped) return newlines(token);
    if (span && depth === 0) return "`" + newlines(token) + "`";
    if (span || token.startsWith("\\")) return token;
    const code = esm ? js(esm) : token;
    depth = Math.max(0, depth + count(code, "{") - count(code, "}"));
    return code;
  });
}

const JS_STRING = new RegExp(STRING, "y");
const JS_REGEX = /\/(?![*/>])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\/\w*/y;
const JS_BLOCK = /\/\*[\s\S]*?\*\//y;
const JS_LINE = /\/\/.*/y;
const JS_TEMPLATE = /(?:\\[\s\S]|\$(?!\{)|[^\\`$])*(?:`|\$\{|$)/y;
const BEFORE_REGEX =
  /(?:^|[(,=:[!&|?{;+\-*%~^]|=>|(?<![\w$.])(?:return|typeof|case|in|of|do|else|void|throw|yield|await))$/;

function js(text) {
  let out = "";
  let i = 0;
  let depth = 0;
  const templates = [];
  const read = (pattern) => {
    pattern.lastIndex = i;
    return pattern.exec(text)?.[0];
  };
  const keep = (token) => {
    out += token;
    i += token.length;
  };
  const template = () => {
    const token = read(JS_TEMPLATE) ?? text.slice(i);
    keep(token);
    if (token.endsWith("${")) templates.push(depth);
  };
  const comment = () => {
    if (!/[\s;,(){}[\]]/.test(text[i - 1] ?? " ")) return null;
    const line = read(JS_LINE);
    if (line === undefined) return read(JS_BLOCK);
    const alone = text.slice(text.lastIndexOf("\n", i) + 1, i).trim() === "";
    const inJsxText = !alone && /<\/|\/>/.test(line);
    return inJsxText ? null : line;
  };
  const apostrophe = () =>
    /\w/.test(text[i - 1] ?? "") && /[a-z]/i.test(text[i + 1] ?? "");
  while (i < text.length) {
    const ch = text[i];
    if (ch === "/") {
      const dropped = comment();
      if (dropped) {
        out += newlines(dropped);
        i += dropped.length;
      } else {
        const regex = BEFORE_REGEX.test(out.slice(-200).trimEnd())
          ? read(JS_REGEX)
          : null;
        keep(regex ?? (text[i + 1] === "/" ? "//" : ch));
      }
    } else if (ch === '"' || (ch === "'" && !apostrophe())) {
      keep(read(JS_STRING));
    } else if (ch === "`") {
      keep(ch);
      template();
    } else if (ch === "}" && templates.at(-1) === depth) {
      templates.pop();
      keep(ch);
      template();
    } else {
      if (ch === "{") depth++;
      if (ch === "}") depth--;
      keep(ch);
    }
  }
  return out;
}

const BY_EXTENSION = [
  [[".css"], css],
  [[".scss", ".less"], scss],
  [[".tsx", ".jsx", ".ts", ".js", ".mjs"], js],
  [[".html", ".svg", ".vue"], html],
  [[".svelte"], template],
  [[".astro"], astro],
  [[".mdx"], mdx],
  [[".tex", ".cls", ".sty"], tex],
];

export function stripComments(text, extension) {
  const strip = BY_EXTENSION.find(([extensions]) =>
    extensions.includes(extension),
  )?.[1];
  return strip ? strip(text) : text;
}
