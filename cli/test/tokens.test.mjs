import assert from "node:assert/strict";
import { test } from "node:test";
import { checkColour, hex, loadTokens, splitShadcn } from "../tokens.mjs";

const oklch = (...components) => ({ colorSpace: "oklch", components });

test("hex matches Tailwind v4's published sRGB values, clipped like them outside the gamut", () => {
  const known = [
    ["#fef2f2", oklch(0.971, 0.013, 17.38)],
    ["#fb2c36", oklch(0.637, 0.237, 25.331)],
    ["#e7000b", oklch(0.577, 0.245, 27.325)],
    ["#c10007", oklch(0.505, 0.213, 27.518)],
    ["#9f0712", oklch(0.444, 0.177, 26.899)],
    ["#0a0a0a", oklch(0.145, 0, 0)],
    ["#737373", oklch(0.556, 0, 0)],
    ["#f4f4f5", oklch(0.967, 0.001, 286.375)],
    ["#ffffff", oklch(1, 0, 0)],
  ];
  for (const [expected, value] of known) assert.equal(hex(value), expected);
});

test("hex carries alpha as a fourth byte", () => {
  assert.equal(hex({ ...oklch(1, 0, 0), alpha: 0.1 }), "#ffffff1a");
});

test("an sRGB token is its hex", () => {
  const t = loadTokens();
  const value = (name) => t.light.find((c) => c.name === name).value;
  assert.equal(hex(value("accent-red")), "#dc2626");
  assert.equal(hex(value("background")), "#ffffff");
  assert.equal(
    t.dark.find((c) => c.name === "background").value.hex,
    "#000000",
  );
});

test("an sRGB token with alpha is refused, its hex would come out opaque", () => {
  const white = { colorSpace: "srgb", components: [1, 1, 1], hex: "#ffffff" };
  assert.throws(
    () => checkColour({ ...white, alpha: 0.1 }, "border"),
    /^Error: border: .*alpha/,
  );
  assert.doesNotThrow(() => checkColour({ ...white, alpha: 1 }, "border"));
  assert.doesNotThrow(() =>
    checkColour({ ...oklch(1, 0, 0), alpha: 0.1 }, "border"),
  );
});

test("light and dark name the same colours", () => {
  const t = loadTokens();
  assert.deepEqual(
    t.light.map((c) => c.name),
    t.dark.map((c) => c.name),
  );
  assert.ok(
    t.light.every((c) => c.description),
    "every light colour has a $description",
  );
});

test("the design's own colours follow shadcn's", () => {
  const { shadcn, own } = splitShadcn(loadTokens().light);
  assert.equal(shadcn.at(-1).name, "sidebar-ring");
  assert.deepEqual(
    own.slice(0, 4).map((c) => c.utility),
    ["grid", "hour", "red", "red-foreground"],
  );
});

const luminance = (value) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex(value).slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [dark, bright] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (bright + 0.05) / (dark + 0.05);
};

test("secondary text is readable on every ground it stands on, a hovered or pressed one included", () => {
  const tokens = loadTokens();
  for (const mode of ["light", "dark"]) {
    const colour = Object.fromEntries(
      tokens[mode].map(({ name, value }) => [name, value]),
    );
    for (const ground of ["background", "card", "muted", "accent"]) {
      const ratio = contrast(colour["muted-foreground"], colour[ground]);
      assert.ok(ratio >= 4.5, `${mode}, on ${ground}: ${ratio.toFixed(2)}`);
    }
  }
});

test("a pressed toggle looks different from a hovered one", () => {
  const tokens = loadTokens();
  for (const mode of ["light", "dark"]) {
    const [muted, accent] = ["muted", "accent"].map((n) =>
      tokens[mode].find((c) => c.name === n),
    );
    assert.notEqual(hex(accent.value), hex(muted.value), mode);
  }
});
