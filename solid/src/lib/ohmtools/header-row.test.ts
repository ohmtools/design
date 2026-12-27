import { expect, test } from "vitest";
import { fitsOneRow } from "./header-row";

// A small phone on its side (568 × 320) with four tabs and five buttons.
const phone = { header: 568, brand: 52, views: 244, actions: 228, rem: 16 };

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

test("a header without views needs no room for them", () => {
  expect(fitsOneRow({ ...phone, views: 0, short: false })).toBe(false);
});

test("until it is measured the header has one row, as most have: a second one would push the content down for a moment", () => {
  const unknown = { header: 0, brand: 0, views: 0, actions: 0, rem: 16 };
  expect(fitsOneRow({ ...unknown, short: false })).toBe(true);
});

test("the gaps between grow with the browser's font size", () => {
  const widths = { header: 549, brand: 100, views: 300, actions: 100 };
  const fits = (rem: number, header = widths.header) =>
    fitsOneRow({ ...widths, header, rem, short: false });
  expect([fits(16), fits(24), fits(24, 573)]).toEqual([true, false, true]);
});
