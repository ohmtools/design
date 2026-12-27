import { expect, test } from "vitest";
import { toastsWithRoom } from "./toast-room";

const fitting = (heights: (number | undefined)[], room: number) =>
  toastsWithRoom(heights, room, 12);

test("as many toasts are shown as have room with the gaps between them, three at most", () => {
  const heights = [50, 50, 50, 50];
  expect(fitting(heights, 1000)).toBe(3);
  expect(fitting(heights, 174)).toBe(3);
  expect(fitting(heights, 173)).toBe(2);
  expect(fitting(heights, 111)).toBe(1);
});

test("the newest toast is shown also without room, and one whose height nobody knows yet is tried", () => {
  expect(fitting([200, 50], 100)).toBe(1);
  expect(fitting([50, undefined, 50], 130)).toBe(3);
  expect(fitting([50, undefined, 50], 100)).toBe(2);
  expect(fitting([], 100)).toBe(3);
});
