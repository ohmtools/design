import type { Locator } from "@playwright/test";
import { settled } from "./look-checks";
import { button, expect, field, test } from "./test";
import { entry, popup, restingBox, select } from "./popup-help";

// Nothing here is about movement, and waiting for it would take half of the time.
test.use({ contextOptions: { reducedMotion: "reduce" } });

const hasFocus = (one: Locator) => one.evaluate((it) => it.contains(document.activeElement));

test("a long popup opens at its beginning, and the keyboard scrolls it from there", async ({
  open,
  step,
}) => {
  test.skip(step === "compact", "the same as on wide screens");
  const page = await open("popup-dialogs");
  // The first control of one lies below its text, the other has none.
  for (const opener of ["Long dialog", "Read"]) {
    await button(page, opener).click();
    const first = page.getByText("Line 1", { exact: true });
    await expect(first).toBeInViewport();
    await restingBox(first);
    await page.keyboard.press("PageDown");
    await expect(first).not.toBeInViewport();
    await page.keyboard.press("Escape");
    await expect(first).toBeHidden();
  }
});

test("the first field has the focus, but not where that would open a phone's keyboard", async ({
  open,
  step,
}) => {
  const page = await open("popup-dialogs");
  const popups = [["Quick settings", "Nickname"]];
  if (step !== "compact") popups.push(["Edit item", "Name"]);
  for (const [opener, label] of popups as [string, string][]) {
    const first = field(popup(page, opener), label);
    if (step === "wide") {
      await button(page, opener).click();
      await expect(first).toBeFocused();
    } else {
      await button(page, opener).tap();
      await restingBox(first);
      await expect(first).not.toBeFocused();
      await page.keyboard.press("Tab");
      await expect(first).toBeFocused();
    }
    await page.keyboard.press("Escape");
    await expect(first).toBeHidden();
  }
});

test("a question starts on its Cancel, so that Enter destroys nothing", async ({ open, step }) => {
  test.skip(step !== "wide", "a drawer has the focus itself");
  const page = await open("popup-dialogs");
  await button(page, "Edit item").click();
  await button(page, "Delete item").click();
  const question = popup(page, "Delete the item?");
  await expect(button(question, "Keep")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(question).toBeHidden();
  await expect(page.getByText("1 cancelled, 0 saved, 0 deleted")).toBeVisible();
});

test("the field the app names has the focus on every step, and one that takes it itself keeps it", async ({
  open,
  step,
}) => {
  test.skip(step === "compact", "the same as on wide screens");
  const page = await open("popup-dialogs");
  await button(page, "Rename").click();
  await expect(field(page, "Second name")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(popup(page, "Rename")).toBeHidden();
  await button(page, "Find").click();
  await restingBox(popup(page, "Find"));
  await expect(field(page, "Search")).toBeFocused();
});

test("a select and a menu with ticks open at the picked entry, and the keys go on from there", async ({
  open,
  step,
}) => {
  test.skip(step === "compact", "the same as on wide screens");
  const page = await open("popup-lists");
  const lists = [
    { name: "Country", opener: page.getByRole("button", { name: /^Picked: / }) },
    { name: "Day", opener: select(page, "Day") },
  ];
  for (const { name, opener } of lists) {
    await opener.click();
    const list = popup(page, name);
    await restingBox(list);
    const picked = entry(list, `${name} 40`);
    await expect(picked).toBeInViewport();
    const isButton = await picked.evaluate((one) => one.matches("button:not([role])"));
    await page.keyboard.press(isButton ? "Tab" : "ArrowDown");
    await page.keyboard.press("Enter");
    await expect(list).toBeHidden();
    await expect(opener).toContainText(`${name} 41`);
  }
});

for (const beside of ["a text", "a button", "a field"])
  test(`a menu in a dialog closed by a press on ${beside} beside it leaves the focus in the dialog`, async ({
    open,
  }) => {
    const page = await open("popup-dialogs");
    await button(page, "Edit item").click();
    const dialog = popup(page, "Edit item");
    await restingBox(dialog);
    await button(dialog, "More").click();
    await restingBox(popup(page, "More"));
    const there = {
      "a text": dialog.getByText("What it is called and how big it is."),
      "a button": button(dialog, "Delete item"),
      "a field": field(dialog, "Name"),
    }[beside]!;
    const { x, y, width, height } = (await there.boundingBox())!;
    await page.mouse.click(x + Math.min(width / 2, 60), y + height / 2);
    await expect(popup(page, "More")).toBeHidden();
    await settled(page);
    await expect(dialog).toBeVisible();
    expect(await hasFocus(dialog)).toBe(true);
  });

test("an entry deleted by its own menu in a popover leaves the focus in the popover", async ({
  open,
}) => {
  const page = await open("vanishing");
  await button(page, "Items").click();
  const items = popup(page, "Items");
  await restingBox(items);
  await button(items, "Lamp").click();
  await restingBox(popup(page, "Lamp"));
  // Sooner a press at the same place is the second half of a double press.
  await page.waitForTimeout(500);
  await page.getByText("Delete it").click();
  await expect(page.getByText("Nothing left")).toBeVisible();
  await settled(page);
  expect(await hasFocus(items)).toBe(true);
});
