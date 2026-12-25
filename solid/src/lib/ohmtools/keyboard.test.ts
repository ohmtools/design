import { expect, test } from "vitest";
import { liftAbove } from "./keyboard";

const WINDOW = 800;
const lifted = (
  keyboard: number,
  field: [number, number],
  description?: [number, number],
) => {
  const span = ([top, height]: [number, number]) => ({
    top,
    bottom: top + height,
  });
  const seen = { top: 0, bottom: WINDOW - keyboard };
  return liftAbove(
    seen,
    keyboard,
    span(field),
    description && span(description),
  );
};

test("a field under the keyboard is lifted just above it, one in sight stays", () => {
  expect(lifted(300, [600, 40])).toBe(152);
  expect(lifted(300, [300, 40])).toBe(0);
});

test("without a keyboard a field scrolled out of sight does not take the app along", () => {
  expect(lifted(0, [1000, 40])).toBe(0);
});

test("a field scrolled away under the keyboard lifts the app by no more than the keyboard", () => {
  expect(lifted(300, [1000, 40])).toBe(300);
});

test("a description next to the field is lifted into sight with it", () => {
  expect(lifted(300, [600, 40], [640, 40])).toBe(192);
});

test("a description too far from the field to show both does not leave the field covered", () => {
  expect(lifted(300, [600, 40], [0, 40])).toBe(152);
});

test("a field taller than what the keyboard leaves is not lifted", () => {
  expect(lifted(300, [100, 600])).toBe(0);
});

test("a window Safari has already moved up counts as it is seen", () => {
  expect(
    liftAbove({ top: 200, bottom: 700 }, 100, { top: 600, bottom: 640 }),
  ).toBe(0);
  expect(
    liftAbove({ top: 200, bottom: 700 }, 100, { top: 700, bottom: 740 }),
  ).toBe(52);
});
