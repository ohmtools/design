import { AxeBuilder } from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { button, expect, test } from "./test";
import {
  enter,
  leave,
  misplaced,
  offStyle,
  OPEN,
  resize,
  settled,
  SIZES,
  violations,
} from "./look-checks";

test.skip(({ step }) => step !== "wide", "each test goes over all sizes itself");
test.use({ contextOptions: { reducedMotion: "reduce" } });

/** One look at the page as it is; light and dark take turns, so a phone and what is wider get both */
async function look(page: Page, turn: number, { covered = false, where = "" } = {}) {
  const colorScheme = turn % 2 ? "dark" : "light";
  const at = `${where} at ${SIZES[turn]!.width}px, ${colorScheme}`;
  await page.emulateMedia({ colorScheme });
  await settled(page);
  expect.soft(await misplaced(page, { covered }), at).toEqual([]);
  expect.soft(await offStyle(page), at).toEqual([]);
  expect.soft(await violations(page), at).toEqual([]);
}

const LONG = {
  English: "Electromagnetic fields and waves in matter",
  Deutsch: "Elektromagnetische Felder und Wellen in Materie",
};

for (const [language, longValue] of Object.entries(LONG))
  test(`every control holds its text on every size, ${language}`, async ({ open }) => {
    const kit = await open("look-kit");
    await kit.getByRole("tab", { name: language, exact: true }).click();
    for (const size of SIZES) {
      await resize(kit, size);
      expect.soft(await misplaced(kit, { shortened: [longValue] }), `${size.width}px`).toEqual([]);
    }
    expect(await offStyle(kit)).toEqual([]);
    for (const colorScheme of ["light", "dark"] as const) {
      await kit.emulateMedia({ colorScheme });
      await settled(kit);
      expect.soft(await violations(kit, { without: "[role=grid]" }), colorScheme).toEqual([]);
    }
  });

test("the calendar has no accessibility violation", async ({ open }) => {
  test.fail(
    process.env.DEMO === "react",
    "react-day-picker names a day 24th beside its text 24 and gives cells a header's scope",
  );
  const kit = await open("look-kit");
  expect(await violations(kit, { only: "[role=grid]" })).toEqual([]);
});

test("the content fits every size and is accessible in light and dark", async ({ demo }) => {
  await button(demo, "More").click();
  for (const where of ["Text", "Popups"]) {
    await demo.getByRole("tab", { name: where }).click();
    for (const [turn, size] of SIZES.entries()) {
      await resize(demo, size);
      await look(demo, turn, { where });
    }
  }
});

for (const [name, state] of Object.entries(OPEN))
  test(`the ${name} fits every size and is accessible in light and dark`, async ({ demo }) => {
    for (const [turn, size] of SIZES.entries()) {
      await resize(demo, size);
      await enter(demo, state);
      await look(demo, turn, { covered: true });
      await leave(demo, state);
    }
  });

test("a toast fits every size and is accessible in light and dark", async ({ demo }) => {
  for (const [turn, size] of SIZES.entries()) {
    await resize(demo, size);
    await button(demo, "Actions").click();
    await demo.getByText("Delete an item").click();
    await expect(button(demo, "Undo")).toBeVisible();
    await look(demo, turn, { covered: true });
    await button(demo, "Undo").click();
    await expect(button(demo, "Undo")).toBeHidden();
  }
});

test("everything lies in a landmark, so that a screen reader can jump to it", async ({ demo }) => {
  test.fail(
    process.env.DEMO === "react",
    "the heading and the bar at the bottom of a phone lie outside",
  );
  await resize(demo, SIZES[0]);
  const { violations } = await new AxeBuilder({ page: demo }).withRules("region").analyze();
  expect(violations.flatMap(({ nodes }) => nodes.map(({ html }) => html))).toEqual([]);
});
