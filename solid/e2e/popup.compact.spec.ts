import { entry, expectInWindow, popup, select } from "./popup-help";
import { button, expect, field, restingBox, test } from "./test";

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

test.fail(
  "on a phone on its side a menu begins at its picked entry, as on a tablet",
  async ({ open, page }) => {
    const window = page.viewportSize()!;
    await open("popup-lists");
    for (const size of [window, { width: 844, height: 390 }]) {
      await page.setViewportSize(size);
      await page.getByRole("button", { name: /^Picked: / }).click();
      const list = popup(page, "Country");
      await restingBox(list);
      await expect(entry(list, "Country 40")).toBeInViewport({
        ratio: 1,
        timeout: 1000,
      });
      await page.keyboard.press("Escape");
      await expect(list).toBeHidden();
    }
  },
);

test("on a tablet what a finger hits in a popup is as high as on a phone", async ({
  open,
}) => {
  for (const [scene, opener, name] of [
    ["popup-lists", "Actions", "Rename"],
    ["popup-lists", "Day", "Day 40"],
    ["popup-dialogs", "Edit item", "Save"],
    ["popup-dialogs", "Long question", "Delete"],
  ] as const) {
    const page = await open(scene);
    await button(page, opener).or(select(page, opener)).tap();
    const { height } = await restingBox(entry(page, name));
    expect.soft(height, name).toBeGreaterThanOrEqual(44);
  }
});

test("a press beside a popover in a panel's sheet leaves the panel open", async ({
  open,
}) => {
  const page = await open("back");
  await button(page, "Groups").click();
  const groups = page.getByRole("dialog", { name: "Groups" });
  await restingBox(groups);
  await button(groups, "Share").click();
  const share = page.getByRole("dialog", { name: "Share" });
  await restingBox(share);
  await page.mouse.click(3, 3);
  await expect(share).toBeHidden();
  await expect(groups).toBeVisible();
  await page.mouse.click(3, 3);
  await expect(groups).toBeHidden();
});
