import { button, expect, test } from "./test";
import {
  deleteAnItem,
  enter,
  leave,
  misplaced,
  OPEN,
  resize,
  settled,
  SIZES,
} from "./look-checks";

test.slow(true, "WebKit takes its time to draw and check a page in every size");
test.use({ contextOptions: { reducedMotion: "reduce" } });

const LONG = {
  English: "Electromagnetic fields and waves in matter",
  Deutsch: "Elektromagnetische Felder und Wellen in Materie",
};

for (const [language, longValue] of Object.entries(LONG))
  test(`every control holds its text on every size, ${language}`, async ({
    open,
  }) => {
    const kit = await open("look-kit");
    await kit.getByRole("tab", { name: language, exact: true }).click();
    for (const size of SIZES) {
      await resize(kit, size);
      expect
        .soft(
          await misplaced(kit, { shortened: [longValue] }),
          `${size.width}px`,
        )
        .toEqual([]);
    }
  });

const SMALL = { width: 320, height: 568 };
const FLAT = { width: 568, height: 320 };
const WORD = "Rindfleischetikettierungsüberwachungsaufgabenübertragungsgesetz";

test("the longest words and lines stay whole and in their boxes", async ({
  open,
}) => {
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

test("a toast's text ends before its button, however long its words", async ({
  open,
}) => {
  const page = await open("look-long-words");
  await button(page, "Melden").click();
  const texts = page.getByRole("region", { name: "Meldungen" }).getByText(WORD);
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

test("a control keeps its height where its column is too short and scrolls", async ({
  demo,
}) => {
  const select = demo.getByRole("combobox", { name: "Size" });
  for (const size of [{ width: 844, height: 390 }, SMALL]) {
    await resize(demo, size);
    expect
      .soft((await select.boundingBox())!.height, `${size.width}px`)
      .toBe(36);
  }
});

test("the content fits every size", async ({ demo }) => {
  await button(demo, "More").click();
  for (const where of ["Text", "Popups"]) {
    await demo.getByRole("tab", { name: where }).click();
    for (const size of SIZES) {
      await resize(demo, size);
      const at = `${where} at ${size.width}px`;
      expect.soft(await misplaced(demo), at).toEqual([]);
    }
  }
});

for (const [name, state] of Object.entries(OPEN))
  test(`the ${name} fits every size`, async ({ demo }) => {
    for (const size of SIZES) {
      await resize(demo, size);
      await enter(demo, state);
      const found = await misplaced(demo, { covered: true });
      expect.soft(found, `${size.width}px`).toEqual([]);
      await leave(demo, state);
    }
  });

test("a toast fits every size", async ({ demo }) => {
  for (const size of SIZES) {
    await resize(demo, size);
    await deleteAnItem(demo);
    const found = await misplaced(demo, { covered: true });
    expect.soft(found, `${size.width}px`).toEqual([]);
    await button(demo, "Undo").click();
    await expect(button(demo, "Undo")).toBeHidden();
  }
});

test("a question's long words break in a narrow window that is lower than wide, too", async ({
  open,
}) => {
  const page = await open("look-long-words");
  await resize(page, FLAT);
  await button(page, "Fragen").click();
  const question = page.getByRole("alertdialog");
  await expect(question).toBeVisible();
  await settled(page);
  const box = (await question.boundingBox())!;
  const text = await question
    .getByText(WORD)
    .last()
    .evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const { left, right } = range.getBoundingClientRect();
      return { left, right };
    });
  expect(text.left).toBeGreaterThanOrEqual(box.x);
  expect(text.right).toBeLessThanOrEqual(box.x + box.width);
});
