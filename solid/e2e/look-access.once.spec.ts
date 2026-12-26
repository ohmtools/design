import { AxeBuilder } from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import {
  deleteAnItem,
  enter,
  leave,
  offStyle,
  OPEN,
  resize,
  settled,
  SIZES,
  violations,
} from "./look-checks";
import { button, expect, test } from "./test";

test.use({ contextOptions: { reducedMotion: "reduce" } });

/** One look at the page as it is; light and dark take turns, so a phone and what is wider get both */
async function look(page: Page, turn: number, where = "") {
  const colorScheme = turn % 2 ? "dark" : "light";
  const at = `${where} at ${SIZES[turn]!.width}px, ${colorScheme}`;
  await page.emulateMedia({ colorScheme });
  await settled(page);
  expect.soft(await offStyle(page), at).toEqual([]);
  expect.soft(await violations(page), at).toEqual([]);
}

for (const language of ["English", "Deutsch"])
  test(`every control is accessible and in the design's style, ${language}`, async ({
    open,
  }) => {
    const kit = await open("look-kit");
    await kit.getByRole("tab", { name: language, exact: true }).click();
    expect(await offStyle(kit)).toEqual([]);
    for (const colorScheme of ["light", "dark"] as const) {
      await kit.emulateMedia({ colorScheme });
      await settled(kit);
      expect
        .soft(await violations(kit, { without: "[role=grid]" }), colorScheme)
        .toEqual([]);
    }
  });

test("the calendar has no accessibility violation", async ({ open }) => {
  const kit = await open("look-kit");
  expect(await violations(kit, { only: "[role=grid]" })).toEqual([]);
});

test("the content is accessible and in the design's style on every size", async ({
  demo,
}) => {
  await button(demo, "More").click();
  for (const where of ["Text", "Popups"]) {
    await demo.getByRole("tab", { name: where }).click();
    for (const [turn, size] of SIZES.entries()) {
      await resize(demo, size);
      await look(demo, turn, where);
    }
  }
});

for (const [name, state] of Object.entries(OPEN))
  test(`the ${name} is accessible and in the design's style on every size`, async ({
    demo,
  }) => {
    for (const [turn, size] of SIZES.entries()) {
      await resize(demo, size);
      await enter(demo, state);
      await look(demo, turn);
      await leave(demo, state);
    }
  });

test("a toast is accessible and in the design's style on every size", async ({
  demo,
}) => {
  for (const [turn, size] of SIZES.entries()) {
    await resize(demo, size);
    await deleteAnItem(demo);
    await look(demo, turn);
    await button(demo, "Undo").click();
    await expect(button(demo, "Undo")).toBeHidden();
  }
});

test("everything lies in a landmark, so that a screen reader can jump to it", async ({
  demo,
}) => {
  await resize(demo, SIZES[0]);
  const { violations } = await new AxeBuilder({ page: demo })
    .withRules("region")
    .analyze();
  expect(
    violations.flatMap(({ nodes }) => nodes.map(({ html }) => html)),
  ).toEqual([]);
});
