import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  checkComponentsJson,
  checkCss,
  checkFile,
  checkShell,
  checkUppercase,
} from "../check.mjs";

const repo = fileURLToPath(new URL("../..", import.meta.url));
const theme = fs.readFileSync(
  path.join(repo, "shadcn/src/styles/ohmtools.css"),
  "utf8",
);

function folder(t, files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ohmtools-check-"));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  for (const [name, text] of Object.entries(files))
    fs.writeFileSync(path.join(dir, name), text);
  return dir;
}

function cli(cwd, ...args) {
  const run = spawnSync(
    process.execPath,
    [path.join(repo, "cli/ohmtools-design.mjs"), ...args],
    {
      cwd,
      encoding: "utf8",
    },
  );
  return { status: run.status, output: run.stdout + run.stderr };
}

test("a file that cannot be read fails the check, and the files after it are still checked", (t) => {
  const dir = folder(t, { "loud.css": ".a { text-transform: uppercase }" });
  const { status, output } = cli(dir, "check", "lib/*.ts", ".", "loud.css");
  assert.equal(status, 1);
  assert.match(output, /^lib\/\*\.ts: cannot be read: no such file$/m);
  assert.match(output, /^\.: cannot be read: a directory/m);
  assert.match(output, /^loud\.css: line 1: uppercase text$/m);
  assert.doesNotMatch(output, /^\s+at /m);
});

test("an unknown option exits 2 with the usage", (t) => {
  const { status, output } = cli(folder(t, {}), "check", "--strict", "a.css");
  assert.equal(status, 2);
  assert.match(output, /Unknown option '--strict'/);
  assert.match(output, /usage: ohmtools-design check/);
  assert.doesNotMatch(output, /^\s+at /m);
});

test("only a declaration of --primary makes a stylesheet a theme, no selector or comment", (t) => {
  const dir = folder(t, {
    "bem.css": ".button--primary:hover { color: var(--primary); }",
    "comment.css":
      '/* --primary: comes from ohmtools.css */\n@import "./ohmtools.css";',
    "theme.css": ":root{--primary:#ff0000}",
  });
  assert.deepEqual(checkFile(path.join(dir, "bem.css")), []);
  assert.deepEqual(checkFile(path.join(dir, "comment.css")), []);
  assert.match(
    checkFile(path.join(dir, "theme.css")).join("\n"),
    /--primary is #ff0000/,
  );
});

test("a glob in a string opens no comment", () => {
  const uncommented = theme.replace(/\/\*[\s\S]*?\*\//g, "");
  const css = `@source "../node_modules/streamdown/dist/*.js";\n${uncommented}/* end */`;
  assert.deepEqual(checkCss(css), []);
  assert.deepEqual(checkShell(css), []);
});

test("a comment sets no text in uppercase", () => {
  for (const [file, text] of [
    ["a.ts", "// Codes are uppercase in the PDF."],
    ["a.ts", "f(); // uppercase\n/** uppercase\n * uppercase */"],
    ["a.ts", "const quote = /['\"`]/; // uppercase"],
    ["a.ts", "const s = `${f({ a: `x` })}`; // uppercase"],
    [
      "a.tsx",
      "<p>\n  Don't {/* uppercase */}\n  {`a`} {/* uppercase */}\n</p>",
    ],
    ["a.css", "/* no text-transform: uppercase */"],
    ["a.scss", "// text-transform: uppercase"],
    [
      "a.html",
      "<!-- uppercase --><script>// uppercase\n</script><style>/* uppercase */</style>",
    ],
    ["a.vue", '<style lang="scss">\n// uppercase\n</style>'],
    [
      "a.astro",
      '---\n// uppercase\nf(); /* uppercase */\n---\n{/* <b class="uppercase"> */}',
    ],
    ["a.svelte", "<p>\n  {/* uppercase */}\n</p>"],
    ["a.tex", "% never \\MakeUppercase\n50\\,\\% \\\\% \\uppercase"],
  ]) {
    assert.deepEqual(checkUppercase(text, file), [], `${file}: ${text}`);
  }
});

test("what only looks like a comment hides no uppercase text", () => {
  for (const [file, text] of [
    ["a.tsx", '<a href="https://x.de" className="uppercase">'],
    ["a.tsx", '<a href="//x.de // y" className="uppercase">'],
    ["a.tsx", '<p>https://x.de <b className="uppercase">x</b></p>'],
    ["a.tsx", '<p>a // b <b className="uppercase">x</b></p>'],
    ["a.tsx", '<code>src/*</code><b className="uppercase" /> {/* x */}'],
    ["a.tsx", '<Input accept="image/*" className="uppercase" /> // */'],
    ["a.ts", "const c = `a // ${x ? `b` : '}'} // uppercase`;"],
    ["a.ts", 'const r = /[/*]\\/\\//, c = "uppercase"; /* x */'],
    ["a.ts", 'const n = a / b, c = "uppercase"; // c'],
    ["a.css", '@source "../x/*.js";.a { text-transform: uppercase } /* x */'],
    [
      "a.css",
      ".a { background: url(//x.de/*.png); text-transform: uppercase } /* x */",
    ],
    ["a.scss", '@use "https://x.de"; .a { text-transform: uppercase }'],
    ["a.html", '<p title="<!--" class="uppercase">a</p><!-- x -->'],
    ["a.html", '<p>{/* <b class="uppercase">x</b> */}</p>'],
    ["a.astro", '<p class="uppercase" title="{/*">a</p>{/* x */}'],
    ["a.astro", "<p class='uppercase'>it's --- // /*</p> {/* x */}"],
    ["a.tex", "50\\,\\% \\MakeUppercase{a}"],
    ["a.tex", "\\url{https://x.de/a%20b} \\verb|%| \\MakeUppercase{a}"],
  ]) {
    assert.deepEqual(
      checkUppercase(text, file),
      ["line 1: uppercase text"],
      `${file}: ${text}`,
    );
  }
});

test("a large generated page full of uppercase text takes a moment, not one pass over it per hit", () => {
  const page = '<p class="uppercase">x</p>\n'.repeat(10000);
  const started = process.cpuUsage();
  assert.equal(checkUppercase(page, "a.html").length, 10000);
  assert.ok(process.cpuUsage(started).user < 3e6);
});

test("uppercase text keeps its line number after a comment", () => {
  assert.deepEqual(
    checkUppercase('/* a\n b\n*/\nconst c = "uppercase";\n', "a.ts"),
    ["line 4: uppercase text"],
  );
});

test("a value under a condition does not replace the theme's own", () => {
  for (const override of [
    "@media print { .dark { --background: #ffffff; } }",
    "@media (prefers-contrast: more) { :root { --border: #000000; --font-sans: serif; } }",
    "@media (prefers-color-scheme: dark) and (prefers-contrast: more) { :root { --border: #fff; } }",
    "@supports (color: color(display-p3 0 0 0)) { :root { --primary: color(display-p3 0 0 0); } }",
  ]) {
    assert.deepEqual(checkCss(theme + override), [], override);
    assert.deepEqual(checkCss(override + theme), [], override);
  }
});

test("a changed value of the theme is found, also in a layer or by the system's colour scheme", () => {
  const changed = ":root { --border: #123456; }";
  assert.match(
    checkCss(`${theme}@layer base { ${changed} }`).join(),
    /^light: --border is #123456/,
  );
  assert.match(
    checkCss(
      `${theme}@media (prefers-color-scheme: dark) { ${changed} }`,
    ).join(),
    /^dark: --border is #123456/,
  );
});

test("the class uppercase counts in @apply too, with variants, not as part of a name", () => {
  for (const classes of [
    "uppercase",
    "flex\n  uppercase",
    "md:uppercase",
    "[&_p]:hover:uppercase!",
    "!uppercase",
    "[text-transform:uppercase]",
  ]) {
    const line = classes.split("\n").length;
    const expected = [`line ${line}: uppercase text`];
    assert.deepEqual(
      checkUppercase(`.a { @apply ${classes}; }`, "a.css"),
      expected,
      classes,
    );
  }
  for (const css of [
    ".a { @apply normal-case label-uppercase uppercase-label; }",
    ".uppercase { @apply flex; }",
    ".a { @apply flex } .uppercase { color: red }",
    "/* @apply uppercase; */",
  ]) {
    assert.deepEqual(checkUppercase(css, "a.css"), [], css);
  }
});

test("a components.json with a byte order mark is read like one without", () => {
  const config = fs.readFileSync(
    path.join(repo, "shadcn/components.json"),
    "utf8",
  );
  assert.deepEqual(checkComponentsJson(`\uFEFF${config}`), []);
});

test("a stylesheet under the import may add variables but not change the theme's values", (t) => {
  const problems = (css) =>
    checkFile(
      path.join(
        folder(t, { "index.css": `@import "./styles/ohmtools.css";\n${css}` }),
        "index.css",
      ),
    );
  for (const [css, expected] of [
    [
      ".dark { --background: #101010; }",
      "dark: --background is #101010, expected #000000",
    ],
    [
      "@layer base { :root { --border: red } }",
      "light: --border is red, expected #e5e5e5",
    ],
    [":root { --radius: 0; }", "light: --radius is 0, expected 0.625rem"],
    [".dark { --radius: 0; }", "dark: --radius is 0, expected 0.625rem"],
    [
      "@theme { --font-mono: Courier; }",
      '--font-mono is Courier, expected "Geist Mono Variable", ui-monospace, monospace',
    ],
    [
      "@media (prefers-color-scheme: dark) { :root { --card: #111 } }",
      "dark: --card is #111, expected #0a0a0a",
    ],
  ]) {
    assert.deepEqual(problems(css), [expected], css);
  }
  for (const css of [
    "",
    ":root { --page-width: 40rem; --brand: #123456; }",
    ".dark { --background: #000; }",
    "@media print { .dark { --background: #ffffff; } :root { --font-sans: serif; } }",
    ".map { --background: #101010; --radius: 0; --font-sans: serif; }",
    ".dark .map { --background: #101010; }",
    "/* .dark { --background: #101010; } */",
  ]) {
    assert.deepEqual(problems(css), [], css);
  }
});

test("the same value or scope in another spelling is no change", () => {
  const written = theme
    .replace("--background: #ffffff;", "--background: White;")
    .replace("--foreground: #0a0a0a;", "--foreground: rgb(10 10 10);")
    .replace("--card: #fafafa;", "--card: rgba(250, 250, 250, 1);")
    .replace("--background: #000000;", "--background: rgb(0 0 0 / 100%);")
    .replace("oklch(0.808 0.114 19.571)", "oklch(80.8% 28.5% 19.571deg)");
  for (const [light, dark] of [
    [":root", ".dark"],
    [":root, :host", ":root.dark"],
    [":host,\n:root", "html.dark, .dark"],
  ]) {
    const css = written
      .replace("\n:root {", `\n${light} {`)
      .replace("\n.dark {", `\n${dark} {`);
    assert.deepEqual(checkCss(css), [], `${light} ${dark}`);
  }
});

test("another value or scope is a change in every spelling", () => {
  for (const [from, to] of [
    ["--background: #ffffff;", "--background: black;"],
    ["--background: #ffffff;", "--background: rgb(255 255 254);"],
    ["--background: #ffffff;", "--background: rgb(255 255 255 / 0.5);"],
    ["--background: #ffffff;", "--background: rgb(255 255 256);"],
    ["--background: #ffffff;", "--background: rgb(255, 255 255);"],
    ["--background: #ffffff;", "--background: #ffffff80;"],
    [
      "--chart-1: oklch(0.808 0.114 19.571);",
      "--chart-1: oklch(80.9% 0.114 19.571);",
    ],
    [
      "--chart-1: oklch(0.808 0.114 19.571);",
      "--chart-1: oklch(0.808 0.114 19.571 / 50%);",
    ],
  ]) {
    assert.equal(checkCss(theme.replace(from, to)).length, 1, to);
  }
  assert.ok(checkCss(theme.replace("\n:root {", "\n.page {")).length > 1);
  assert.match(
    checkCss(`${theme}:root, .dark { --ring: #fff; }`).join("\n"),
    /^light.*\ndark/,
  );
  assert.match(
    checkCss(`${theme}:root.dark { --ring: #fff; }`).join("\n"),
    /^dark: --ring/,
  );
});

test("add with a wrong name copies nothing, also beside --all", (t) => {
  const dir = folder(t, {});
  const { status, output } = cli(dir, "add", "--all", "nope");
  assert.equal(status, 2);
  assert.match(output, /^unknown component: nope$/m);
  assert.deepEqual(fs.readdirSync(dir), []);
  assert.equal(cli(dir, "add", "--all").status, 0);
});

test("a sentence with the word uppercase sets no text in uppercase", () => {
  for (const [file, text] of [
    ["a.ts", 'const hint = "At least one uppercase letter";'],
    ["a.ts", "const hint = 'Use uppercase letters, digits and signs.';"],
    ["a.ts", '["Password must contain an uppercase letter", "8 characters"]'],
    ["a.ts", "`${name} must be uppercase`"],
    ["a.tsx", "<p>\n  Don't use only\n  uppercase letters\n</p>"],
    ["a.html", "<p>The code is written in uppercase.</p>"],
  ]) {
    assert.deepEqual(checkUppercase(text, file), [], `${file}: ${text}`);
  }
});

test("a class or style is never taken for a sentence", () => {
  for (const [file, text] of [
    [
      "a.tsx",
      '<p className="flex uppercase italic truncate">The letter is a</p>',
    ],
    ["a.tsx", '<p title="At least one letter" className="uppercase">'],
    ["a.tsx", "<p className={`uppercase ${the} letter must be`}>"],
    [
      "a.tsx",
      '<p style={{ textTransform: "uppercase" }}>The letter must be a</p>',
    ],
    ["a.ts", 'cn("Header uppercase", a && "one")'],
    ["a.ts", "cn({ uppercase: a, letter: the })"],
    [
      "a.ts",
      'cva("the-letter uppercase", { variants: { to: { a: "md:uppercase" } } })',
    ],
    ["a.ts", 'const c = "[text-transform:uppercase] a the";'],
    ["a.ts", 'const c = "text-xs uppercase the one";'],
    ["a.ts", 'const c = "label block uppercase",\n  hint = "must be the one";'],
    ["a.html", "<p class=uppercase>The letter is a</p>"],
    ["a.vue", "<style>.a { @apply uppercase; }</style><p>The letter is a</p>"],
    ["a.svelte", "<p class:uppercase={a}>The letter is a</p>"],
  ]) {
    assert.deepEqual(
      checkUppercase(text, file),
      ["line 1: uppercase text"],
      `${file}: ${text}`,
    );
  }
});

test("uppercase text is found in rarer spellings and in Less, SVG and MDX", () => {
  for (const [file, text] of [
    ["a.css", ".a { TEXT-TRANSFORM: UPPERCASE }"],
    ["a.tsx", '<p style={{ textTransform: "UPPERCASE" }}>'],
    ["a.html", '<p style="text-transform: Uppercase">'],
    ["a.less", ".a { .b(); text-transform: uppercase } // x"],
    ["a.svg", '<text text-transform="uppercase">x</text>'],
    ["a.svg", "<style>.a { text-transform: UPPERCASE }</style>"],
    ["a.mdx", '<p className="uppercase">Don\'t</p> {/* x */}'],
    ["a.mdx", 'All src/* files <p className="uppercase">x</p> {/* x */}'],
    [
      "a.vue",
      '<style lang="less">.a { text-transform: uppercase } // x\n</style>',
    ],
  ]) {
    assert.deepEqual(
      checkUppercase(text, file),
      ["line 1: uppercase text"],
      `${file}: ${text}`,
    );
  }
  for (const [file, text] of [
    ["a.ts", 'const table = { transform: "UPPERCASE" };'],
    ["a.less", "// text-transform: uppercase"],
    ["a.vue", '<style lang="less">\n// uppercase\n</style>'],
    ["a.svg", "<!-- uppercase -->"],
    ["a.mdx", '{/* uppercase */}\n\n```tsx\n<p className="uppercase">\n```\n'],
  ]) {
    assert.deepEqual(checkUppercase(text, file), [], `${file}: ${text}`);
  }
});

test("a page about the word uppercase may show it as code, in MDX that sets no text", () => {
  for (const text of [
    "Use the `uppercase` class (`a\nuppercase`), {x} and ``a ` uppercase``.",
    "- a\n\n  ```css\n  .a { text-transform: uppercase }\n  ```\n",
    "import a from 'a'; // uppercase\n\nText",
    "`a` or an uppercase letter, as in `b`.\n\n[c](d)",
  ]) {
    assert.deepEqual(checkUppercase(text, "a.mdx"), [], text);
  }
  for (const [text, line] of [
    ["<p className={`uppercase ${a}`}>`a`</p>", 1],
    ["{f({ a: 1 }, `uppercase`)}", 1],
    ["export const c = {\n  a: 1,\n\n  b: `uppercase`,\n};", 4],
    ['a ` b\n\n<p className="uppercase" />\n\nc ` d', 3],
  ]) {
    assert.deepEqual(
      checkUppercase(text, "a.mdx"),
      [`line ${line}: uppercase text`],
      text,
    );
  }
});

test("--help names every file type in which uppercase text is looked for", (t) => {
  const { output } = cli(folder(t, {}), "--help");
  const named = output
    .match(/no uppercase text in ([\s\S]*?)\n\n/)[1]
    .match(/\.\w+/g);
  const text = '<p class="uppercase"> text-transform: uppercase; \\uppercase';
  for (const extension of named)
    assert.ok(checkUppercase(text, `a${extension}`).length, extension);
  assert.equal(named.length, 17);
});

test("--primary in another selector or under a condition makes no stylesheet a theme", (t) => {
  const problems = (css) =>
    checkFile(path.join(folder(t, { "index.css": css }), "index.css"));
  for (const css of [
    ".marke { --primary: #ff0000; }",
    ".dark .marke { --primary: #ff0000; }",
    "@media print { :root { --primary: #000000; } }",
    '@import "tailwindcss";\n.marke { --primary: #ff0000; }',
  ]) {
    assert.deepEqual(problems(css), [], css);
  }
  for (const css of [
    ":root, :host { --primary: #0a0a0a; }",
    ":root.dark { --primary: #fafafa; }",
    "@layer base { :root { --primary: #0a0a0a; } }",
    "@media (prefers-color-scheme: dark) { :root { --primary: #fafafa; } }",
  ]) {
    assert.match(problems(css).join("\n"), /^light: --background missing/, css);
  }
});

test("the CI step of the READMEs checks components at every depth, though bash leaves ** at one level", (t) => {
  for (const readme of ["README.md", "README.en.md"]) {
    const [, step] = fs
      .readFileSync(path.join(repo, readme), "utf8")
      .match(/- run: (?:\|\n)?([\s\S]*?)\n\s*```/);
    const dir = folder(t, {});
    for (const place of ["", "a", "a/b"]) {
      fs.mkdirSync(path.join(dir, "src/components", place), {
        recursive: true,
      });
      fs.writeFileSync(
        path.join(dir, "src/components", place, "T.tsx"),
        'cn("uppercase");',
      );
    }
    const command = `node "${path.join(repo, "cli/ohmtools-design.mjs")}"`;
    fs.writeFileSync(
      path.join(dir, "step.sh"),
      step.replace(
        "npx --yes --allow-git=root github:ohmtools/design",
        () => command,
      ),
    );
    const { stderr } = spawnSync("bash", ["-e", "step.sh"], {
      cwd: dir,
      encoding: "utf8",
    });
    for (const file of ["T.tsx", "a/T.tsx", "a/b/T.tsx"]) {
      assert.ok(
        stderr.includes(`src/components/${file}: line 1: uppercase text`),
        `${readme}: ${file}`,
      );
    }
  }
});

test("a value of the theme changed in nested CSS is found like one written flat", (t) => {
  const problems = (css) =>
    checkFile(path.join(folder(t, { "index.css": css }), "index.css"));
  const value = "--background: #123456;";
  const light = "light: --background is #123456, expected #ffffff";
  const dark = "dark: --background is #123456, expected #000000";
  for (const [css, expected] of [
    [`:root { @media (prefers-color-scheme: dark) { ${value} } }`, dark],
    [`:root { @media (prefers-color-scheme: light) { ${value} } }`, light],
    [`:root { @variant dark { ${value} } }`, dark],
    [`@variant dark { :root { ${value} } }`, dark],
    [`:root { &.dark { ${value} } }`, dark],
    [`html { &.dark { ${value} } }`, dark],
    [`:root { .a &, & { ${value} } }`, light],
    [`:root { @layer base { ${value} } }`, light],
    [`:root { --a: 1; @media print { --b: 2; } ${value} }`, light],
    [`:root, [data-x=")"] { ${value} }`, light],
  ]) {
    assert.deepEqual(problems(css), [expected], css);
    assert.deepEqual(checkCss(theme + css), [expected], css);
  }
  for (const css of [
    `:root { @media print { ${value} } }`,
    `:root { @media print { &.dark { ${value} --primary: #000; } } }`,
    `:root { @supports (color: color(display-p3 0 0 0)) { ${value} } }`,
    `:root { @media (prefers-color-scheme: dark) { @media print { ${value} } } }`,
    `:root { @variant dark { @variant wide { ${value} } } }`,
    `:root { @starting-style { ${value} } }`,
    `:root { .map { ${value} } }`,
    `:root { :is(.a, &, .b) .map { ${value} } }`,
    `.dark { & .map { ${value} } }`,
    `.map { .dark & { ${value} } }`,
    `.map { .dark { ${value} } }`,
    `.map { &.dark { ${value} } }`,
    `.map { @variant dark { ${value} --primary: #000; } }`,
    `:root { .map:is(.a, &, :not(.b)) { ${value} } }`,
  ]) {
    assert.deepEqual(problems(css), [], css);
    assert.deepEqual(checkCss(theme + css), [], css);
    assert.deepEqual(checkCss(css + theme), [], css);
  }
});

test("a brace in a string, a url or an escaped class opens and closes no rule", (t) => {
  for (const rule of [
    `.a::before { content: "{"; }`,
    `.a::before { content: "}"; }`,
    `.a { background: url(data:image/svg+xml,{); }`,
    `.a { background: url(data:image/svg+xml,a\\){); }`,
    `.\\{a { color: red; }`,
    `.a::before { content: "one \\\r\n two"; }`,
  ]) {
    const changed = `${rule} :root { --mark: "}"; --background: #123456; }`;
    assert.deepEqual(
      checkFile(path.join(folder(t, { "index.css": changed }), "index.css")),
      ["light: --background is #123456, expected #ffffff"],
      rule,
    );
    assert.deepEqual(
      checkCss(theme.replace(".dark {", () => `${rule} .dark {`)),
      [],
      rule,
    );
  }
});

test("a comment in an export over several lines of MDX is one with Windows line endings, too", () => {
  const text =
    "export const a = {\n  // uppercase\n  b: 1,\n};\n\n// uppercase\n";
  for (const written of [text, text.replaceAll("\n", "\r\n")]) {
    assert.deepEqual(checkUppercase(written, "a.mdx"), [
      "line 6: uppercase text",
    ]);
  }
});
