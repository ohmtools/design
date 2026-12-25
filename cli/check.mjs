import fs from "node:fs";
import path from "node:path";
import { CSS_TOKEN, stripComments } from "./comments.mjs";
import { checkCopy } from "./components.mjs";
import { DESIGN_CSS } from "./outputs.mjs";
import {
  cssColor,
  cssDimension,
  cssFont,
  loadTokens,
  root,
} from "./tokens.mjs";

const CONDITION = /^@(?:media|supports|container|variant)\b/;
const COLOR_SCHEME =
  /^@media\s*(?:(?:only\s+)?(?:screen|all)\s+and\s*)?\(\s*prefers-color-scheme\s*:\s*(?:dark|light)\s*\)$/;
const DARK_VARIANT = /^@variant\s+dark$/;
const KEEPS_SELECTOR = /^@(?:media|supports|container|variant|layer)\b/;
const DARK = new Set([".dark", ":root.dark", ".dark:root", "html.dark"]);

const isCondition = (rule) =>
  CONDITION.test(rule) && !COLOR_SCHEME.test(rule) && !DARK_VARIANT.test(rule);
const setsDark = (rule) =>
  /prefers-color-scheme\s*:\s*dark/.test(rule) || DARK_VARIANT.test(rule);

const tokens = (css) => css.match(CSS_TOKEN) ?? [];

function selectorList(rule) {
  const parts = [""];
  let depth = 0;
  for (const token of tokens(rule)) {
    if (token === "(") depth++;
    if (token === ")") depth--;
    if (token === "," && depth === 0) parts.push("");
    else parts[parts.length - 1] += token;
  }
  return parts.map((part) => part.trim());
}

function nestedSelectors(rules) {
  let outer = [];
  for (const rule of rules) {
    if (KEEPS_SELECTOR.test(rule)) continue;
    const own = rule.startsWith("@") ? [] : selectorList(rule);
    const nest = (parent) =>
      own.map((part) =>
        part.includes("&")
          ? part.replaceAll("&", () => parent)
          : `${parent} ${part}`,
      );
    outer = own.length && outer.length ? outer.flatMap(nest) : own;
  }
  return outer;
}

export function themeDeclarations(css) {
  const text = stripComments(css, ".css");
  const found = {
    light: new Map(),
    dark: new Map(),
    font: null,
    mono: null,
    unconditional: new Set(),
  };
  const { unconditional } = found;
  const stack = [];
  let buffer = "";
  const declare = (raw) => {
    const match = raw.trim().match(/^--([\w-]+)\s*:\s*([\s\S]+)$/);
    if (!match) return;
    const [, name, value] = match;
    const conditional = stack.some(isCondition);
    const scopes = nestedSelectors(stack);
    const isDark = scopes.some((scope) => DARK.has(scope));
    const isRoot = scopes.includes(":root");
    const inTheme = isRoot || isDark;
    const applies = (key, atBase = inTheme) => {
      if (conditional || !atBase) return !unconditional.has(key);
      unconditional.add(key);
      return true;
    };
    const setsFont = inTheme || /^@theme\b/.test(stack.at(-1) ?? "");
    if (name === "font-sans" && applies(name, setsFont))
      found.font = value.trim();
    if (name === "font-mono" && applies(name, setsFont))
      found.mono = value.trim();
    const darkMode = stack.some(setsDark);
    if (!inTheme) return;
    const modes = new Set([
      ...(isRoot ? [darkMode ? "dark" : "light"] : []),
      ...(isDark ? ["dark"] : []),
    ]);
    for (const mode of modes) {
      if (applies(`${mode} ${name}`)) found[mode].set(name, value.trim());
    }
  };
  for (const token of tokens(text)) {
    if (token === "{") {
      stack.push(buffer.trim());
      buffer = "";
    } else if (token === "}") {
      declare(buffer);
      stack.pop();
      buffer = "";
    } else if (token === ";") {
      declare(buffer);
      buffer = "";
    } else {
      buffer += token;
    }
  }
  return found;
}

const BYTE = String.raw`(25[0-5]|2[0-4]\d|1?\d?\d)`;
const ALPHA = String.raw`\s*(?:[/,]\s*([\d.]+)(%?)\s*)?`;
const RGB = new RegExp(
  String.raw`^rgba?\(\s*${BYTE}\s*([,\s])\s*${BYTE}\s*\2\s*${BYTE}${ALPHA}\)$`,
  "i",
);
const OKLCH = new RegExp(
  String.raw`^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)(%?)\s+([\d.]+)(?:deg)?${ALPHA}\)$`,
  "i",
);
const NAMED = { white: [255, 255, 255, 1], black: [0, 0, 0, 1] };

const alphaOf = (number, percent) =>
  number === undefined ? 1 : Number(number) / (percent ? 100 : 1);

function parseSrgb(value) {
  const named = NAMED[value.toLowerCase()];
  if (named) return named;
  const rgb = value.match(RGB);
  if (rgb)
    return [...[rgb[1], rgb[3], rgb[4]].map(Number), alphaOf(rgb[5], rgb[6])];
  const hex = value.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (!hex) return null;
  const digits =
    hex[1].length <= 4 ? [...hex[1]].map((d) => d + d).join("") : hex[1];
  const [r, g, b, alpha = 255] = digits
    .match(/../g)
    .map((byte) => parseInt(byte, 16));
  return [r, g, b, alpha / 255];
}

function parseOklch(value) {
  const m = value.match(OKLCH);
  if (!m) return null;
  const lightness = Number(m[1]) / (m[2] ? 100 : 1);
  const chroma = Number(m[3]) * (m[4] ? 0.004 : 1);
  return [lightness, chroma, Number(m[5]), alphaOf(m[6], m[7])];
}

export function sameValue(actual, expected) {
  for (const parse of [parseOklch, parseSrgb]) {
    const a = parse(actual);
    const e = parse(expected);
    if (a && e) return a.every((n, i) => Math.abs(n - e[i]) < 1e-6);
  }
  const even = (v) =>
    v
      .replace(/\s+/g, " ")
      .replace(/-?\d*\.?\d+/g, (n) => String(Number(n)))
      .replace(/'/g, '"')
      .trim()
      .toLowerCase();
  return even(actual) === even(expected);
}

export function checkCss(css, t = loadTokens(), { partial = false } = {}) {
  const found = themeDeclarations(css);
  const problems = [];
  const compare = (label, key, actual, expected, optional = partial) => {
    const declared = partial ? found.unconditional.has(key) : actual != null;
    if (!declared) {
      if (!optional) problems.push(`${label} missing, expected ${expected}`);
    } else if (!sameValue(actual, expected)) {
      problems.push(`${label} is ${actual}, expected ${expected}`);
    }
  };
  const expect = (mode, name, expected, optional) =>
    compare(
      `${mode}: --${name}`,
      `${mode} ${name}`,
      found[mode].get(name),
      expected,
      optional,
    );
  for (const c of t.light) expect("light", c.name, cssColor(c.value));
  for (const c of t.dark) expect("dark", c.name, cssColor(c.value));
  expect("light", "radius", cssDimension(t.radius));
  expect("dark", "radius", cssDimension(t.radius), true);
  compare("--font-sans", "font-sans", found.font, cssFont(t.font));
  compare("--font-mono", "font-mono", found.mono, cssFont(t.mono));
  return problems;
}

const SHELL = [
  "@custom-variant compact",
  "@custom-variant wide",
  "@custom-variant short",
  "@utility popup-glass",
];

function statement(text, head) {
  const pattern = head
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/ /g, "\\s+");
  const start = text.search(new RegExp(pattern + "(?![\\w-])"));
  if (start < 0) return null;
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === ";" && depth === 0) return text.slice(start, i + 1);
    if (text[i] === "{") depth++;
    if (text[i] === "}" && --depth === 0) return text.slice(start, i + 1);
  }
  return null;
}

const squash = (text) =>
  text
    .replace(/\s+/g, " ")
    .replace(/\s*([{};,])\s*/g, "$1")
    .trim();

export function checkShell(css) {
  const app = stripComments(css, ".css");
  const design = stripComments(
    fs.readFileSync(path.join(root, DESIGN_CSS), "utf8"),
    ".css",
  );
  return SHELL.flatMap((head) => {
    const actual = statement(app, head);
    if (actual === null) return [`${head} missing, copy it from ${DESIGN_CSS}`];
    return squash(actual) === squash(statement(design, head))
      ? []
      : [`${head} differs from ${DESIGN_CSS}`];
  });
}

const REACT_STYLE = {
  file: "shadcn/components.json",
  keys: [
    "style",
    "tailwind.baseColor",
    "tailwind.cssVariables",
    "iconLibrary",
    "menuColor",
    "menuAccent",
  ],
};
const SOLID_STYLE = {
  file: "solid/components.json",
  keys: ["style", "menuColor", "menuAccent"],
};

const at = (object, key) => key.split(".").reduce((o, k) => o?.[k], object);

export function checkComponentsJson(text) {
  let config;
  try {
    config = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch (error) {
    return [`not JSON: ${error.message}`];
  }
  const forSolid = /^https:\/\/solid-ui\.com\//.test(config?.$schema);
  const { file, keys } = forSolid ? SOLID_STYLE : REACT_STYLE;
  const design = JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
  return keys
    .filter((key) => at(config, key) !== at(design, key))
    .map(
      (key) =>
        `${key} is ${JSON.stringify(at(config, key))}, expected ${JSON.stringify(at(design, key))}`,
    );
}

const positions = (pattern) => (text) =>
  [...text.matchAll(pattern)].map((m) => m.index);

const appliedUppercase = (css) =>
  [...css.matchAll(/@apply\s((?:\[[^\]]*\]|[^;{}[])*)/g)].flatMap((rule) => {
    const start = rule.index + rule[0].length - rule[1].length;
    return positions(/(?<![^\s:!])uppercase(?![^\s!\]])/g)(rule[1]).map(
      (i) => start + i,
    );
  });

const TEXT_END = /["`<>{}()=;:]|(?<![a-z])'|'(?![a-z])/i;
const CLASS_LIKE = /[\w\]][-/_][\w[]|[[\]@&]/;
const PROSE = new Set(
  (
    "a an and are at be character characters contain contains is least letter letters " +
    "must need needs not of one only or should the to use with without your"
  ).split(" "),
);

const LONGEST_SENTENCE = 500;

function inSentence(code, index) {
  const end = index + "uppercase".length;
  const start = Math.max(0, index - LONGEST_SENTENCE);
  const before = code.slice(start, index).split(TEXT_END).at(-1);
  const after = code.slice(end, end + LONGEST_SENTENCE).split(TEXT_END, 1)[0];
  if (/\S$/.test(before) || /^[^\s.,?]/.test(after)) return false;
  if (CLASS_LIKE.test(before) || CLASS_LIKE.test(after)) return false;
  const words = `${before} ${after}`.toLowerCase().match(/[a-z]+/g) ?? [];
  return new Set(words.filter((word) => PROSE.has(word))).size >= 2;
}

const uppercaseInCode = (code) => [
  ...positions(/\buppercase\b/g)(code).filter(
    (index) => !inSentence(code, index),
  ),
  ...positions(/text-?transform["']?\s*[:=]\s*["'`]?uppercase\b/gi)(code),
];

const UPPERCASE = [
  {
    ext: [".css", ".scss", ".less"],
    find: (css) => [
      ...positions(/text-transform\s*:\s*uppercase/gi)(css),
      ...appliedUppercase(css),
    ],
  },
  {
    ext: [
      ...[".tsx", ".jsx", ".ts", ".js", ".mjs", ".mdx"],
      ...[".html", ".svg", ".vue", ".svelte", ".astro"],
    ],
    find: uppercaseInCode,
  },
  {
    ext: [".tex", ".cls", ".sty"],
    find: positions(/\\(?:MakeUppercase|uppercase)\b/g),
  },
];

export function checkUppercase(text, file) {
  const extension = path.extname(file);
  const rule = UPPERCASE.find((r) => r.ext.includes(extension));
  if (!rule) return [];
  const code = stripComments(text, extension);
  const found = rule.find(code).sort((a, b) => a - b);
  let line = 1;
  const lines = found.map((index, i) => {
    line += code.slice(found[i - 1] ?? 0, index).split("\n").length - 1;
    return line;
  });
  return [...new Set(lines)].map((n) => `line ${n}: uppercase text`);
}

const READ_ERRORS = {
  ENOENT: "no such file",
  EISDIR: "a directory, name the files in it",
};

function checkStylesheet(text) {
  const css = stripComments(text, ".css");
  const { unconditional } = themeDeclarations(text);
  if (
    !unconditional.has("light primary") &&
    !unconditional.has("dark primary")
  ) {
    return checkCss(text, undefined, { partial: true });
  }
  const shell = /@import\s+["']tailwindcss["']/.test(css)
    ? checkShell(text)
    : [];
  return [...checkCss(text), ...shell];
}

export function checkFile(file) {
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (error) {
    return [`cannot be read: ${READ_ERRORS[error.code] ?? error.message}`];
  }
  const problems = [];
  if (path.basename(file) === "components.json")
    problems.push(...checkComponentsJson(text));
  else if (path.extname(file) === ".css")
    problems.push(...checkStylesheet(text));
  problems.push(...checkCopy(text));
  problems.push(...checkUppercase(text, file));
  return problems;
}
