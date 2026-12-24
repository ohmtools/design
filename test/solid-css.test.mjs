import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { checkCss, checkShell } from "../scripts/check.mjs";
import { stripComments } from "../scripts/comments.mjs";
import { shadcnCss, solidCss } from "../scripts/outputs.mjs";
import { cssDimension, cssEasing, loadTokens, root } from "../scripts/tokens.mjs";

const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const STYLES = "solid/src/styles";
const css = read(`${STYLES}/ohmtools.css`);

const statements = (text) =>
  stripComments(text, ".css")
    .split(/(?<=[;}])\n+(?=[^\s}])/)
    .map((statement) => statement.trim());
// Solid's says their easing and durations as theme tokens.
const MOVING = "::view-transition-group(*),\n::view-transition-old(*),\n::view-transition-new(*)";
const PANEL_GOES = 'html[data-transition="panel"]::view-transition-old(panel):only-child';
const heads = (list) => list.map((statement) => statement.split(/ \{\n| \(/)[0]);

test("the Solid stylesheet carries the theme, the step variants and popup-glass", () => {
  assert.deepEqual(checkCss(css), []);
  assert.deepEqual(checkShell(css), []);
});

test("the stylesheets for React and Solid differ in nothing but this", () => {
  const react = statements(shadcnCss(loadTokens()));
  const solid = statements(css);
  assert.deepEqual(heads(solid.filter((s) => !react.includes(s))), [
    "@layer ui-sdk;",
    '@import "./solid-ui.css";',
    ...(css.includes("popup.css") ? ['@import "./popup.css";'] : []),
    "@custom-variant narrow",
    "@theme",
    "@layer base",
    MOVING,
    'html[data-transition="panel"]',
    PANEL_GOES,
    "@media",
  ]);
  const onlyReact = heads(react.filter((s) => !solid.includes(s)));
  assert.deepEqual(onlyReact.slice(0, 2), [
    '@import "tw-animate-css";',
    '@import "shadcn/tailwind.css";',
  ]);
  for (const head of onlyReact.slice(2).filter((head) => head !== MOVING && head !== PANEL_GOES)) {
    assert.match(head, /^@media$|data-transition="(forward|back)"|data-transition\^?="view-/);
  }
});

test("UI SDK's layer is named before Tailwind's: the first is the weakest", () => {
  assert.equal(statements(css)[0], "@layer ui-sdk;");
});

test("the Solid stylesheet imports every stylesheet beside it", () => {
  const beside = fs.readdirSync(path.join(root, STYLES)).filter((file) => file !== "ohmtools.css");
  const imported = [...css.matchAll(/@import "\.\/([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(imported.sort(), beside.sort());
});

test("popup.css is imported once it is there", () => {
  const imports = (beside) => solidCss(loadTokens(), beside).match(/@import "\.\/.*/g);
  assert.deepEqual(imports(["solid-ui.css"]), ['@import "./solid-ui.css";']);
  assert.deepEqual(imports(["solid-ui.css", "popup.css"]), [
    '@import "./solid-ui.css";',
    '@import "./popup.css";',
  ]);
});

test("the step queries of Solid's steps.ts are the variants of its stylesheet", () => {
  const steps = read("solid/src/lib/ohmtools/steps.ts");
  const query = (name) => steps.match(new RegExp(`\\b${name}: "([^"]+)"`))[1];
  assert.ok(css.includes(`@media ${query("compact")} {`));
  assert.ok(css.includes(`@custom-variant wide (@media ${query("wide")});`));
  assert.ok(css.includes(`@custom-variant short (@media ${query("short")});`));
  assert.ok(css.includes(`@custom-variant narrow (@media (width < 40rem) and (not (${query("short")})));`));
});

test("beside the theme no stylesheet of Solid says the design's easing or durations as numbers", () => {
  const { easing, durationIn, durationOut } = loadTokens();
  const numbers = [cssEasing(easing), cssDimension(durationIn), cssDimension(durationOut)];
  const theme = css.match(/^@theme \{[\s\S]*?\n\}/m)?.[0] ?? "";
  for (const number of numbers) assert.ok(theme.includes(`: ${number};`), number);
  for (const file of fs.readdirSync(path.join(root, STYLES))) {
    const rest = stripComments(read(`${STYLES}/${file}`), ".css").replace(theme, "");
    for (const number of numbers) assert.ok(!rest.includes(number), `${file}: ${number}`);
  }
});

test("with reduced motion nothing has a transition, a scrim included, which `*` does not match", () => {
  const rule = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
  const [, everything] = rule.match(/^ {2}\*,([\s\S]*?)\n {2}\}/m);
  assert.match(everything, /::backdrop[^}]*transition-property: none !important/);
  assert.doesNotMatch(everything, /transition-d/);
});
