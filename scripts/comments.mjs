const STRING = String.raw`"(?:\\[\s\S]|[^"\\\n])*"?|'(?:\\[\s\S]|[^'\\\n])*'?`;
const CSS_BLOCK = String.raw`\/\*[\s\S]*?(?:\*\/|$)`;
const CSS_OTHER = String.raw`${STRING}|url\(\s*(?!["'\s])[^)]*\)|\\[\s\S]`;
const CSS = new RegExp(`(${CSS_BLOCK})|${CSS_OTHER}`, "gi");
const SCSS = new RegExp(`(${CSS_BLOCK}|\\/\\/.*)|${CSS_OTHER}`, "gi");
const TEX = /(%.*)|\\verb\*?([^\w\s*]).*?\2|\\(?:url|href|path)\s*\{[^{}\n]*\}|\\[\s\S]/g;
const HTML =
  /(<!--[\s\S]*?-->)|<(script|style)\b((?:"[^"]*"|'[^']*'|[^>"'])*)>([\s\S]*?)<\/\2\s*>|<[a-z](?:"[^"]*"|'[^']*'|[^>"'])*>/gi;

const MDX = /(^(```+|~~~+)[\s\S]*?^\2|(?<=\{\s*)\/\*[\s\S]*?\*\/(?=\s*\}))/gm;

const newlines = (text) => text.replace(/[^\n]+/g, "");
const dropFirstGroup = (pattern) => (text) =>
  text.replace(pattern, (token, comment) => (comment ? newlines(comment) : token));

const css = dropFirstGroup(CSS);
const scss = dropFirstGroup(SCSS);
const tex = dropFirstGroup(TEX);
const mdx = dropFirstGroup(MDX);

const html = (text) =>
  text.replace(HTML, (token, comment, element, attributes, content) => {
    if (comment) return newlines(comment);
    if (!content) return token;
    const styles = /\blang=["']?(?:s[ac]ss|less)/i.test(attributes) ? scss : css;
    const strip = element.toLowerCase() === "script" ? js : styles;
    const start = token.lastIndexOf(content);
    return token.slice(0, start) + strip(content) + token.slice(start + content.length);
  });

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
  const apostrophe = () => /\w/.test(text[i - 1] ?? "") && /[a-z]/i.test(text[i + 1] ?? "");
  while (i < text.length) {
    const ch = text[i];
    if (ch === "/") {
      const dropped = comment();
      if (dropped) {
        out += newlines(dropped);
        i += dropped.length;
      } else {
        const regex = BEFORE_REGEX.test(out.slice(-200).trimEnd()) ? read(JS_REGEX) : null;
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
  [[".html", ".svg", ".vue", ".svelte", ".astro"], html],
  [[".mdx"], mdx],
  [[".tex", ".cls", ".sty"], tex],
];

export function stripComments(text, extension) {
  const strip = BY_EXTENSION.find(([extensions]) => extensions.includes(extension))?.[1];
  return strip ? strip(text) : text;
}
