import { renderHook } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { createStep, currentStep, QUERIES } from "./steps";

const SIZES = [
  [360, 780, "narrow"],
  [639, 900, "narrow"],
  [640, 900, "compact"],
  [568, 320, "compact"],
  [599, 599, "narrow"],
  [834, 1194, "compact"],
  [1023, 700, "compact"],
  [1024, 500, "wide"],
  [1440, 900, "wide"],
] as const;

test("at every width script and style sheet say the same step", async () => {
  const said = document.body.appendChild(document.createElement("div"));
  said.className =
    "order-1 compact:order-2 wide:order-3 narrow:opacity-10 short:rotate-90 rotate-0";
  const { result: step } = renderHook(createStep);
  for (const [width, height, expected] of SIZES) {
    await page.viewport(width, height);
    await expect.poll(() => (flush(), step())).toBe(expected);
    expect(currentStep()).toBe(expected);
    const { order, opacity, rotate } = getComputedStyle(said);
    expect(["narrow", "compact", "wide"][Number(order) - 1], `${width} × ${height}`).toBe(expected);
    expect(opacity === "0.1").toBe(expected === "narrow");
    expect(rotate === "90deg").toBe(matchMedia(QUERIES.short).matches);
  }
  said.remove();
});
