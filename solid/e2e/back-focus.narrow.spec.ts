import type { Locator, Page } from "@playwright/test";
import { expectDepth, title } from "./back-help";
import { button, expect, field, test } from "./test";

const expectFocusWithin = (element: Locator) =>
  expect
    .poll(() => element.evaluate((one) => one.contains(document.activeElement)))
    .toBe(true);

const showsRing = (element: Locator) =>
  element.evaluate((one) => one.matches(":focus-visible"));

/** The key stays down: the browser repeats it */
async function holdEscape(page: Page) {
  for (let i = 0; i < 5; i++) await page.keyboard.down("Escape");
  await page.keyboard.up("Escape");
}

test("a turn is no closing: what opened the page gets the focus once the sheet it became closes", async ({
  open,
}) => {
  const page = await open("back");
  await button(page, "Groups").click();
  await expect(title(page, "Groups")).toBeVisible();
  await page.setViewportSize({ width: 844, height: 390 });
  await expectFocusWithin(page.getByRole("dialog", { name: "Groups" }));
  await page.keyboard.press("Escape");
  await expect(title(page, "Groups")).toBeHidden();
  await expect(button(page, "Groups")).toBeFocused();
});

// Everything above also holds while things move; what follows only waits less without it.
test.describe("without motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("a field that focuses itself keeps the focus as its page opens, and an Esc it uses does not leave the page", async ({
    open,
  }) => {
    const page = await open("back");
    await button(page, "Help").click();
    await button(page, "Contact us").click();
    await expect(field(page, "Message")).toBeFocused();
    await page.keyboard.type("Hello");
    await page.keyboard.press("Escape");
    await expect(field(page, "Message")).toHaveValue("");
    await expect(title(page, "Contact")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(title(page, "Help")).toBeVisible();
  });

  test("after a touch the focus returns without a ring, though the browser takes typing on the phone's keyboard for the keyboard's use", async ({
    open,
  }) => {
    const page = await open("back");
    await button(page, "Help").tap();
    await button(page, "Contact us").tap();
    await expect(field(page, "Message")).toBeFocused();
    await page.keyboard.type("Hello");
    await expectDepth(page, 2);
    await page.goBack();
    await expect(title(page, "Help")).toBeVisible();
    await page.goBack();
    await expect(button(page, "Help")).toBeFocused();
    expect(await showsRing(button(page, "Help"))).toBe(false);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Enter");
    await expect(title(page, "Help")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(button(page, "Help")).toBeFocused();
    expect(await showsRing(button(page, "Help"))).toBe(true);
  });

  test("Esc goes back one level per press, however long it is held, also with the focus on nothing", async ({
    open,
  }) => {
    const page = await open("back");
    await button(page, "Groups").click();
    await button(page, "Show Robotics").click();
    await expect(title(page, "Robotics")).toBeVisible();
    await holdEscape(page);
    await button(page, "Show Robotics").click();
    await expect(title(page, "Robotics")).toBeVisible();
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await page.keyboard.press("Escape");
    await expect(title(page, "Groups")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(title(page, "Groups")).toBeHidden();
  });

  test("of two pages only the one opened last can be reached", async ({
    open,
  }) => {
    const page = await open("back");
    await button(page, "Groups").click();
    await button(page, "Open the settings").click();
    await expect(title(page, "Settings")).toBeVisible();
    const reached = new Set<string>();
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("Tab");
      reached.add(
        await page.evaluate(() => {
          const one = document.activeElement!;
          return one === document.body
            ? ""
            : one.getAttribute("aria-label") || one.textContent;
        }),
      );
    }
    reached.delete("");
    expect([...reached].toSorted()).toEqual(["About", "Back", "General"]);
  });
});
