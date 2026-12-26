import { expectInWindow, popup, restingBox } from "./popup-help";
import { button, expect, field, test } from "./test";

// Popups are here what they are on wide screens, but a finger opens them and the window may be low.
test.use({ contextOptions: { reducedMotion: "reduce" } });

test("the first field of a popover does not have the focus after a tap, that would open the keyboard", async ({
  open,
}) => {
  const page = await open("popup-dialogs");
  const first = field(popup(page, "Quick settings"), "Nickname");
  await button(page, "Quick settings").tap();
  await restingBox(first);
  await expect(first).not.toBeFocused();
  await page.keyboard.press("Tab");
  await expect(first).toBeFocused();
});

test("on a phone on its side popups fit the window, and their last button can be reached", async ({
  open,
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await open("popup-dialogs");
  for (const [opener, last] of [
    ["Long question", "Delete"],
    ["Long dialog", "Save"],
  ] as const) {
    await button(page, opener).click();
    const shown = page.getByRole("dialog").or(page.getByRole("alertdialog"));
    await expectInWindow(page, await restingBox(shown));
    await button(shown, last).click();
    await expect(shown).toBeHidden();
  }
  await expect(page.getByText("0 cancelled, 1 saved, 1 deleted")).toBeVisible();
  await button(page, "Read").click();
  await expectInWindow(page, await restingBox(popup(page, "Lines")));
});
