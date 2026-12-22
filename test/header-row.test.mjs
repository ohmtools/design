import assert from "node:assert/strict";
import { test } from "node:test";
import { fitsOneRow } from "../shadcn/src/lib/ohmtools/header-row.ts";

// A small phone turned sideways (568 × 320) with four tabs and five buttons, in px.
const phone = { room: 520, brand: 28, views: 244, actions: 212 };

test("on a short screen the views stay in the one row, a second one would cost the content its height", () => {
  assert.equal(fitsOneRow({ ...phone, short: true }), true);
  assert.equal(fitsOneRow({ ...phone, short: false }), false);
});

test("where no tab fits beside a long name, the views leave the row on short screens too, or they would lie under the buttons", () => {
  assert.equal(fitsOneRow({ ...phone, brand: 204, short: true }), false);
});

test("a header without views has one row", () => {
  assert.equal(fitsOneRow({ ...phone, brand: 400, views: 0, short: false }), true);
});
