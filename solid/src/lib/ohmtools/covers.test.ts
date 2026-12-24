import { expect, test } from "vitest";
import { type Covering, inPlaceOfSheet, topmost } from "./covers";

const page = (order: number): Covering => ({ order, as: "page" });
const sheet = (order: number): Covering => ({ order, as: "sheet" });

test("on top is what was opened last, in whatever order a turned device reports it", () => {
  expect(topmost([])).toBeUndefined();
  expect(topmost([page(2), page(1)])).toEqual(page(2));
  expect(topmost([page(1), sheet(3), page(2)])).toEqual(sheet(3));
});

test("a sheet stands in the place of another only if the one came as the other went", () => {
  expect(inPlaceOfSheet([sheet(1)], [sheet(2)])).toEqual(sheet(2));
  expect(inPlaceOfSheet([], [sheet(2)])).toBeUndefined();
  expect(inPlaceOfSheet([sheet(1)], [sheet(1), sheet(2)])).toBeUndefined();
  expect(inPlaceOfSheet([page(1)], [sheet(2)])).toBeUndefined();
  expect(inPlaceOfSheet([page(1)], [sheet(1)]), "a turn").toBeUndefined();
});
