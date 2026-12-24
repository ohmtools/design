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
test.slow(true, "WebKit takes its time to draw and check a page in every size");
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

const SMALL = { width: 320, height: 568 };
const FLAT = { width: 568, height: 320 };
const WORD = "Rindfleischetikettierungsüberwachungsaufgabenübertragungsgesetz";

test("the longest words and lines stay whole and in their boxes", async ({ open }) => {
  const page = await open("look-long-words");
  for (const size of [SMALL, FLAT, ...SIZES]) {
    await resize(page, size);
    const at = `${size.width}px`;
    expect.soft(await misplaced(page, { shortened: [WORD] }), at).toEqual([]);
    for (const name of ["Fragen", "Bearbeiten", "Menü"]) {
      await button(page, name).click();
      await settled(page);
      const found = await misplaced(page, { shortened: [WORD], covered: true });
      expect.soft(found, `${name} at ${at}`).toEqual([]);
      await page.keyboard.press("Escape");
      await settled(page);
    }
  }
});

test("a toast's text ends before its button, however long its words", async ({ open }) => {
  const page = await open("look-long-words");
  await button(page, "Melden").click();
  const texts = page.getByRole("region", { name: "Benachrichtigungen" }).getByText(WORD);
  await expect(texts).toHaveCount(2);
  for (const size of [SMALL, ...SIZES]) {
    await resize(page, size);
    const undo = (await button(page, "Rückgängig").boundingBox())!;
    for (const text of await texts.all()) {
      const right = await text.evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.getBoundingClientRect().right;
      });
      expect.soft(right, `${size.width}px`).toBeLessThanOrEqual(undo.x);
    }
  }
});

test("a control keeps its height where its column is too short and scrolls", async ({ demo }) => {
  const select = demo.getByRole("combobox", { name: "Size" });
  for (const size of [{ width: 844, height: 390 }, SMALL]) {
    await resize(demo, size);
    expect.soft((await select.boundingBox())!.height, `${size.width}px`).toBe(36);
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
