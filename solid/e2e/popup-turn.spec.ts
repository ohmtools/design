import type { Page } from "@playwright/test";
import { button, expect, field, test } from "./test";
import { expectInWindow, popup, restingBox, select } from "./popup-help";

// Nothing here is about movement, and waiting for it would take half of the time.
test.use({ contextOptions: { reducedMotion: "reduce" } });

test.beforeEach(({ step }) => {
  test.skip(step !== "narrow", "only a phone changes its step when it is turned");
});

const upright = (page: Page) => page.setViewportSize({ width: 390, height: 844 });
const onItsSide = (page: Page) => page.setViewportSize({ width: 844, height: 390 });

test("what is typed, marked and focused in a popup stays when the phone is turned there and back", async ({
  open,
}) => {
  for (const [scene, opener, name, label] of [
    ["popup-dialogs", "Quick settings", "Quick settings", "Nickname"],
    ["popup-page", "Plan a trip", "New trip", "Destination"],
  ] as const) {
    const page = await open(scene);
    await button(page, opener).click();
    const typed = field(popup(page, name), label);
    await typed.fill("typed");
    await typed.evaluate((one: HTMLInputElement) => one.setSelectionRange(1, 3));
    for (const turn of [onItsSide, upright]) {
      await turn(page);
      await restingBox(typed);
      await expect(typed).toHaveValue("typed");
      await expect(typed).toBeFocused();
      const marked = await typed.evaluate((one: HTMLInputElement) => [
        one.selectionStart,
        one.selectionEnd,
      ]);
      expect(marked).toEqual([1, 3]);
    }
  }
});

test("a popup is where it was scrolled to after the phone was turned", async ({ open }) => {
  const page = await open("popup-dialogs");
  await button(page, "Long dialog").click();
  await page
    .getByText("Line 20", { exact: true })
    .evaluate((one) => one.scrollIntoView({ block: "start" }));
  for (const turn of [onItsSide, upright]) {
    await turn(page);
    await restingBox(page.getByRole("dialog"));
    await expect(page.getByText("Line 22", { exact: true })).toBeInViewport();
    await expect(page.getByText("Line 1", { exact: true })).not.toBeInViewport();
  }
});

test("popups over each other keep their order when the phone is turned, and each is left in its turn", async ({
  open,
}) => {
  const page = await open("popup-dialogs");
  const [dialog, question] = [popup(page, "Edit item"), popup(page, "Delete the item?")];
  await button(page, "Edit item").click();
  await field(dialog, "Name").fill("Chair");
  await button(dialog, "Delete item").click();
  await restingBox(question);
  await onItsSide(page);
  await expectInWindow(page, await restingBox(question));
  await button(question, "Keep").click();
  await expect(question).toBeHidden();
  await expect(field(dialog, "Name")).toHaveValue("Chair");
  await button(dialog, "Explain").click();
  const explanation = popup(page, "Explanation");
  await restingBox(explanation);
  await upright(page);
  await restingBox(explanation);
  await page.keyboard.press("Escape");
  await expect(explanation).toBeHidden();
  await expect(field(dialog, "Name")).toHaveValue("Chair");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByText("3 cancelled")).toBeVisible();
  await button(page, "Edit item").click();
  await expect(dialog).toBeVisible();
});

test("a popup at a button far down comes to it after the turn, in the window and over its dialog", async ({
  open,
}) => {
  const lists = await open("popup-lists");
  // The React version does not scroll to the button with reduced motion.
  await lists.emulateMedia({ reducedMotion: "no-preference" });
  await button(lists, "More").click();
  await restingBox(popup(lists, "Entry"));
  await onItsSide(lists);
  await expectAt(lists, "Entry", await restingBox(lists.locator("[aria-label=More]")));

  const page = await upright(lists).then(() => open("popup-dialogs"));
  await button(page, "Edit item").click();
  const dialog = popup(page, "Edit item");
  await select(dialog, "Size").click();
  await restingBox(popup(page, "Size"));
  await onItsSide(page);
  await expectInWindow(page, await restingBox(popup(page, "Size")));
  await page.getByText("Large", { exact: true }).last().click();
  await expect(popup(page, "Size")).toBeHidden();
  await expect(select(dialog, "Size")).toContainText("Large");
  await expect(page.getByText("0 cancelled")).toBeVisible();
});

async function expectAt(page: Page, name: string, at: { y: number; height: number }) {
  const box = await restingBox(popup(page, name));
  await expectInWindow(page, box);
  const gap = Math.max(box.y - at.y - at.height, at.y - box.y - box.height);
  expect(gap).toBeGreaterThanOrEqual(0);
  expect(gap).toBeLessThan(10);
}
