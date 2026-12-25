import { expect, test } from "vitest";
import { fitsOneRow } from "./header-row";

// A small phone on its side (568 × 320) with four tabs and five buttons.
const phone = { header: 568, brand: 52, views: 244, actions: 228 };

test("on a short screen the views stay in the one row, a second one would cost the content its height", () => {
  expect(fitsOneRow({ ...phone, short: true })).toBe(true);
  expect(fitsOneRow({ ...phone, short: false })).toBe(false);
});

test("where no tab fits beside a long name, the views leave the row on short screens too, or they would lie under the buttons", () => {
  expect(fitsOneRow({ ...phone, brand: 228, short: true })).toBe(false);
});

test("one tab that is narrower than the least room needs no more than itself", () => {
  expect(fitsOneRow({ ...phone, brand: 240, views: 50, short: true })).toBe(
    true,
  );
});

test("a header without views has one row", () => {
  expect(fitsOneRow({ ...phone, brand: 424, views: 0, short: false })).toBe(
    true,
  );
});
