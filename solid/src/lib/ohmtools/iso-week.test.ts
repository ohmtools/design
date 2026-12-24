import { expect, test } from "vitest";
import { isoWeek } from "./iso-week";

test.each([
  ["2026-12-10", 50],
  ["2026-12-31", 53],
  ["2027-01-03", 53],
  ["2027-01-04", 1],
  ["2024-12-29", 52],
  ["2024-12-30", 1],
  ["2026-01-01", 1],
  ["2022-01-01", 52],
])("%s lies in week %i", (date, week) => {
  expect(isoWeek(date)).toBe(week);
});
