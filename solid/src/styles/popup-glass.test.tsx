import { render } from "@solidjs/testing-library";
import { For } from "solid-js";
import { afterEach, expect, test } from "vitest";

afterEach(() => document.documentElement.classList.remove("dark"));

const TEXTS = [
  "foreground",
  "muted-foreground",
  "destructive",
  "warning",
  "secondary",
];

function light([r, g, b]: Uint8ClampedArray) {
  const linear = (part: number) => {
    const value = part / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r!) + 0.7152 * linear(g!) + 0.0722 * linear(b!) + 0.05;
}

/** How far the colours stand out from a dialog's glass over the darkened page */
function contrasts() {
  const { container } = render(() => (
    <div class="popup-glass">
      <For each={TEXTS}>
        {(name) => <i style={{ color: `var(--${name})` }} />}
      </For>
    </div>
  ));
  const glass = container.querySelector(".popup-glass")!;
  const pixel = new OffscreenCanvas(1, 1).getContext("2d", {
    willReadFrequently: true,
  })!;
  const isDark = document.documentElement.classList.contains("dark");
  const lay = (colour: string) => {
    pixel.fillStyle = colour;
    pixel.fillRect(0, 0, 1, 1);
    return light(pixel.getImageData(0, 0, 1, 1).data);
  };
  const ground = () => {
    lay(getComputedStyle(document.body).backgroundColor);
    lay(isDark ? "rgb(0 0 0 / 70%)" : "rgb(0 0 0 / 40%)");
    return lay(getComputedStyle(glass).backgroundColor);
  };
  return TEXTS.map((name, i) => {
    const [one, other] = [
      ground(),
      lay(getComputedStyle(glass.children[i]!).color),
    ];
    return [name, Math.max(one, other) / Math.min(one, other)] as const;
  });
}

test.each(["light", "dark"])(
  "in %s mode every colour for text can be read on a dialog's glass, and a secondary button is seen",
  (mode) => {
    document.documentElement.classList.toggle("dark", mode === "dark");
    for (const [name, contrast] of contrasts())
      expect
        .soft(contrast, name)
        .toBeGreaterThanOrEqual(name === "secondary" ? 1.2 : 4.5);
  },
);
