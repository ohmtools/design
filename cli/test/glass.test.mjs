import assert from "node:assert/strict";
import test from "node:test";
import { shadcnCss } from "../outputs.mjs";
import { hex, loadTokens } from "../tokens.mjs";

const tokens = loadTokens();
const css = shadcnCss(tokens);
const glass = css.match(/@utility popup-glass \{[\s\S]*?\n\}/)[0];
const percent = (pattern) => Number(glass.match(pattern)[1]) / 100;
const POPOVER = percent(/var\(--popover\) (\d+)%/);
const MUTED = percent(/--muted: .*?(\d+)%/);
const ACCENT = percent(/--accent: .*?(\d+)%/);
const MUTED_TEXT = percent(
  /--muted-foreground: .*var\(--foreground\) (\d+)%, transparent/,
);
const RED_TEXT = percent(
  /--destructive: .*var\(--accent-red\) (\d+)%, var\(--foreground\)/,
);
const [, AMBER, amberShare] = glass.match(
  /--warning: color-mix\(in oklab, (#[0-9a-f]{6}) (\d+)%, var\(--foreground\)\)/,
);
const AMBER_TEXT = Number(amberShare) / 100;
const SECONDARY = percent(/--secondary: .*?(\d+)%/);
const SATURATE = Number(glass.match(/saturate\(([\d.]+)\)/)[1]);

const SCRIM = { light: 0.4, dark: 0.7 };
const MENU_FOCUS = { light: 0.1, dark: 0.2 };
const PAGES = ["#ffffff", "#000000", "#2563eb", "#f59e0b", "#16a34a"];

const rgb = (value) =>
  [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16) / 255);
const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const encoded = (v) =>
  v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
const clip = (v) => Math.min(1, Math.max(0, v));
const over = (top, ground, alpha) =>
  top.map((v, i) => v * alpha + ground[i] * (1 - alpha));
const times = (matrix, v) =>
  matrix.map((row) => row.reduce((sum, m, i) => sum + m * v[i], 0));

const LUMA = [0.213, 0.715, 0.072];
const saturated = (c) => {
  const grey = LUMA.reduce((sum, m, i) => sum + m * c[i], 0);
  return c.map((v) => clip(grey + (v - grey) * SATURATE));
};

// Björn Ottosson's OKLab matrices.
const oklab = (c) =>
  times(
    [
      [0.2104542553, 0.793617785, -0.0040720468],
      [1.9779984951, -2.428592205, 0.4505937099],
      [0.0259040371, 0.7827717662, -0.808675766],
    ],
    times(
      [
        [0.4122214708, 0.5363325363, 0.0514459929],
        [0.2119034982, 0.6806995451, 0.1073969566],
        [0.0883024619, 0.2817188376, 0.6299787005],
      ],
      c.map(linear),
    ).map(Math.cbrt),
  );
const fromOklab = (lab) =>
  times(
    [
      [4.0767416621, -3.3077115913, 0.2309699292],
      [-1.2684380046, 2.6097574011, -0.3413193965],
      [-0.0041960863, -0.7034186147, 1.707614701],
    ],
    times(
      [
        [1, 0.3963377774, 0.2158037573],
        [1, -0.1055613458, -0.0638541728],
        [1, -0.0894841775, -1.291485548],
      ],
      lab,
    ).map((v) => v ** 3),
  ).map((v) => encoded(clip(v)));

const luminance = (c) => times([[0.2126, 0.7152, 0.0722]], c.map(linear))[0];
const contrast = (a, b) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

test("no colour of the glass is mixed from itself, which CSS would drop", () => {
  for (const [, name, value] of glass.matchAll(/--([\w-]+): ([^;]+);/g)) {
    assert.ok(!value.includes(`var(--${name})`), name);
  }
});

test("the glass darkens amber in light mode only, no more specific than its other colours: an app's class replaces it", () => {
  assert.equal(glass.match(/--warning:/g).length, 1);
  assert.match(glass, /&:where\(:not\(\.dark \*\)\) \{\s*--warning:/);
});

for (const mode of ["light", "dark"]) {
  const token = (name) =>
    rgb(hex(tokens[mode].find((c) => c.name === name).value));
  const text = token("foreground");
  const red = fromOklab(
    over(oklab(token("accent-red")), oklab(text), RED_TEXT),
  );
  const amber =
    mode === "light"
      ? fromOklab(over(oklab(rgb(AMBER)), oklab(text), AMBER_TEXT))
      : token("warning");
  const glassOver = (page, scrim) =>
    over(token("popover"), saturated(over([0, 0, 0], page, scrim)), POPOVER);
  const readable = (colour, ground, where) => {
    const ratio = contrast(colour, ground);
    assert.ok(ratio >= 4.5, `${where}: ${ratio.toFixed(2)}:1`);
  };

  test(`${mode}: secondary text on the glass over a scrim is readable whatever page lies behind`, () => {
    for (const page of PAGES) {
      const ground = glassOver(rgb(page), SCRIM[mode]);
      for (const tint of [0, MUTED, ACCENT]) {
        const surface = over(text, ground, tint);
        readable(
          over(text, surface, MUTED_TEXT),
          surface,
          `${page}, tint ${tint}`,
        );
      }
    }
  });

  test(`${mode}: a pressed toggle differs from a hovered one on the glass`, () => {
    for (const scrim of [0, SCRIM[mode]]) {
      const ground = glassOver(token("background"), scrim);
      const ratio = contrast(
        over(text, ground, ACCENT),
        over(text, ground, MUTED),
      );
      assert.ok(ratio >= 1.09, `scrim ${scrim}: ${ratio.toFixed(3)}:1`);
    }
  });

  // Over solid black in light mode a red dark enough would look brown everywhere else.
  const behindRed =
    mode === "light" ? PAGES.filter((page) => page !== "#000000") : PAGES;

  test(`${mode}: red text on the glass over a scrim is readable, also over coloured content`, () => {
    for (const page of behindRed)
      readable(red, glassOver(rgb(page), SCRIM[mode]), page);
  });

  test(`${mode}: red text stays readable under the pointer over the app's own ground`, () => {
    const page = token("background");
    readable(
      red,
      over(text, glassOver(page, SCRIM[mode]), MUTED),
      "a row in a drawer",
    );
    readable(
      red,
      over(red, glassOver(page, 0), MENU_FOCUS[mode]),
      "a row in a menu",
    );
  });

  // Over a scrim with black or a strong colour behind it, light mode's falls to 3.1 to 4.2:1.
  test(`${mode}: amber text on the glass is readable over the app's own ground`, () => {
    for (const scrim of [0, SCRIM[mode]]) {
      readable(amber, glassOver(token("background"), scrim), `scrim ${scrim}`);
    }
  });

  test(`${mode}: a secondary button is seen as one on the glass, and its text is readable`, () => {
    for (const scrim of [0, SCRIM[mode]]) {
      const ground = glassOver(token("background"), scrim);
      const button = over(text, ground, SECONDARY);
      const ratio = contrast(button, ground);
      assert.ok(ratio >= 1.25, `scrim ${scrim}: ${ratio.toFixed(3)}:1`);
      readable(token("secondary-foreground"), button, `scrim ${scrim}`);
    }
  });
}
