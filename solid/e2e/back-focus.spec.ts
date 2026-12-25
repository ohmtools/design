import type { Locator, Page } from "@playwright/test";
import { expectDepth, title } from "./back-help";
import { settled } from "./look-checks";
import { popup } from "./popup-help";
import { button, expect, field, test } from "./test";

const region = (page: Page, name: string) =>
  page.getByRole("region", { name, exact: true });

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

test("a page that closes gives the focus back to what opened it, whichever way it is left", async ({
  open,
  step,
}) => {
  test.skip(step === "wide", "no pages of their own there");
  const page = await open("back");
  const ways = [
    () => button(page, "Back").click(),
    () => page.keyboard.press("Escape"),
    () => page.goBack(),
  ];
  for (const leave of ways) {
    await button(page, "Help").click();
    await expect(title(page, "Help")).toBeVisible();
    await expectDepth(page, 1);
    await leave();
    await expect(button(page, "Help")).toBeFocused();
  }
});

test("a sidebar closed with the focus inside gives it to its button in the header: to what switched it last, or, open since the app loaded, to the one pressed until then", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "only there a panel is a sidebar");
  const page = await open("back-panels");
  const close = () => button(page, "Close").press("Enter");
  await expect(title(page, "All notes")).toBeVisible();
  await button(page, "Clear the note").focus();
  await close();
  await expect(title(page, "All notes")).toBeHidden();
  await expect(button(page, "Notes")).toBeFocused();
  await button(page, "Notes").press("Enter");
  await button(page, "Groups").press("Enter");
  await expect(title(page, "All groups")).toBeVisible();
  await button(page, "Fold all").focus();
  await close();
  await expect(title(page, "All groups")).toBeHidden();
  await expect(button(page, "Groups")).toBeFocused();
});

test("a turn is no closing: what opened the page gets the focus once the sheet it became closes", async ({
  open,
  step,
}) => {
  test.skip(step !== "narrow", "only a phone changes from a page to a sheet");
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

  test("a page takes the focus as it opens, without a ring: the next Tab is its back arrow", async ({
    open,
    step,
  }) => {
    test.skip(step === "wide", "no pages of their own there");
    const page = await open("back");
    const name = step === "narrow" ? "Groups" : "Settings";
    await button(page, name).focus();
    await page.keyboard.press("Enter");
    await expect(region(page, name)).toBeFocused();
    const { outlineStyle, boxShadow } = await region(page, name).evaluate(
      (one) => {
        const { outlineStyle, boxShadow } = getComputedStyle(one);
        return { outlineStyle, boxShadow };
      },
    );
    expect([outlineStyle, boxShadow]).toEqual(["none", "none"]);
    await page.keyboard.press("Tab");
    await expect(button(page, "Back")).toBeFocused();
  });

  test("a field that focuses itself keeps the focus as its page opens, and an Esc it uses does not leave the page", async ({
    open,
    step,
  }) => {
    test.skip(step !== "narrow", "the same wherever there are pages");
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

  test("what a menu's item opened gives the focus to the menu's button, for the item is gone", async ({
    open,
    step,
  }) => {
    const page = await open("back");
    const opened = { "Open the help": "Help", "Import a file": "Import" };
    for (const [item, name] of Object.entries(opened)) {
      if (step === "wide" && name === "Help") continue;
      await button(page, "More").click();
      await page.getByText(item).click();
      const container = page.getByRole(name === "Help" ? "region" : "dialog", {
        name,
      });
      await expectFocusWithin(container);
      await page.keyboard.press("Escape");
      await expect(container).toBeHidden();
      await expect(button(page, "More")).toBeFocused();
    }
  });

  test("if what opened the page is gone, the last thing used before gets the focus, but no text field, which would open the keyboard", async ({
    open,
    step,
  }) => {
    test.skip(step === "wide", "no pages of their own there");
    const page = await open("back");
    await button(page, "Help").click();
    await page.keyboard.press("Escape");
    await expect(button(page, "Help")).toBeFocused();
    await field(page, "Search").click();
    await button(page, "Start the tour").click();
    await expect(title(page, "Help")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(button(page, "Help")).toBeFocused();
  });

  test("after a touch the focus returns without a ring, though the browser takes typing on the phone's keyboard for the keyboard's use", async ({
    open,
    step,
  }) => {
    test.skip(step !== "narrow", "the same wherever there are pages");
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

  test("where the app puts the focus as its page closes, it stays, a text field too", async ({
    open,
    step,
  }) => {
    test.skip(step === "wide", "no pages of their own there");
    const page = await open("back");
    await button(page, "Help").click();
    await button(page, "Search instead").click();
    await expect(title(page, "Help")).toBeHidden();
    await expect(field(page, "Search")).toBeFocused();
    await page.keyboard.type("Maths");
    await expect(field(page, "Search")).toHaveValue("Maths");
  });

  test("Esc goes back one level per press, however long it is held, also with the focus on nothing", async ({
    open,
    step,
  }) => {
    test.skip(step !== "narrow", "only phones show a panel as a page");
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

  test("a question over a page takes Esc before it, alone however long it is held", async ({
    open,
    step,
  }) => {
    test.skip(step === "wide", "no pages of their own there");
    const page = await open("back");
    await button(page, "Settings").click();
    await page.getByRole("button", { name: "General" }).click();
    await button(page, "Reset").click();
    await expect(page.getByText("Reset everything?")).toBeVisible();
    await holdEscape(page);
    await expect(page.getByText("Reset everything?")).toBeHidden();
    await expect(button(page, "Reset")).toBeFocused();
    await expect(title(page, "General")).toBeVisible();
  });

  test("of two pages only the one opened last can be reached", async ({
    open,
    step,
  }) => {
    test.skip(step !== "narrow", "only phones show a panel as a page");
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

  test("back in the list of the settings the focus is on the row of the section just left", async ({
    open,
    step,
  }) => {
    test.skip(step === "wide", "the settings are a dialog there");
    const page = await open("back");
    const about = page.getByRole("button", { name: "About" });
    await button(page, "Settings").click();
    await about.click();
    await expect(title(page, "About")).toBeVisible();
    await expectDepth(page, 2);
    await page.goBack();
    await expect(about).toBeFocused();
  });

  test("a sheet the settings covered comes back with the focus on the button that opened them", async ({
    open,
    step,
  }) => {
    test.skip(step !== "compact", "only there a panel is a sheet");
    const page = await open("back");
    await button(page, "Groups").click();
    await button(page, "Open the settings").click();
    await expect(title(page, "Settings")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(button(page, "Open the settings")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(title(page, "Groups")).toBeHidden();
    await expect(button(page, "Groups")).toBeFocused();
  });

  test("a sheet that becomes a sidebar hands its focus on, and closed it goes to what opened it", async ({
    open,
    step,
  }) => {
    test.skip(
      step !== "compact",
      "only an iPad changes from a sheet to a sidebar",
    );
    const page = await open("back");
    await button(page, "Groups").click();
    await button(page, "Close").focus();
    await page.setViewportSize({ width: 1194, height: 834 });
    await expectFocusWithin(region(page, "Groups"));
    await button(page, "Close").press("Enter");
    await expect(title(page, "Groups")).toBeHidden();
    await expect(button(page, "Groups")).toBeFocused();
  });

  test("an entry deleted by its own menu leaves the focus in the dialog, not on what lies behind it", async ({
    open,
  }) => {
    const page = await open("back");
    const dialog = page.getByRole("dialog", { name: "All subjects" });
    await button(page, "Subjects").click();
    await button(page, "Maths").click();
    await page.getByText("Delete Maths").click();
    await expect(button(page, "Maths")).toBeHidden();
    await expectFocusWithin(dialog);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(button(page, "Subjects")).toBeFocused();
    // UI SDK warns a second later.
    await page.waitForTimeout(1200);
  });

  test("a panel the app takes away gives the focus back as one that is closed", async ({
    open,
  }) => {
    const page = await open("vanishing");
    await button(page, "Notes").click();
    await expect(title(page, "Notes")).toBeVisible();
    await button(page, "Remove the panel").click();
    await expect(title(page, "Notes")).toBeHidden();
    await expect(button(page, "Notes")).toBeFocused();
  });

  test("a question that closes over a sheet leaves the focus in the sheet, though it was a sidebar as the question came", async ({
    demo,
    step,
  }) => {
    test.skip(step !== "wide", "only a sidebar becomes a sheet");
    await button(demo, "Notes").click();
    await button(demo, "Actions").click();
    await demo.getByText("Delete all", { exact: true }).click();
    const question = popup(demo, "Delete all items?");
    await expect(question).toBeVisible();
    await demo.setViewportSize({ width: 834, height: 1194 });
    const sheet = demo.getByRole("dialog", { name: "Notes" });
    await expect(sheet).toBeVisible();
    await settled(demo);
    await button(demo, "Keep").click();
    await expect(question).toBeHidden();
    await expectFocusWithin(sheet);
  });
});

for (const reducedMotion of ["reduce", "no-preference"] as const)
  test(`a section picked in the settings' dialog has the focus as that becomes a page, motion ${reducedMotion}`, async ({
    open,
    step,
  }) => {
    test.skip(step !== "wide", "the settings are a dialog only there");
    const page = await open("panels-area");
    await page.emulateMedia({ reducedMotion });
    for (const size of [
      { width: 834, height: 1194 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await button(page, "Show the constants").click();
      await expect(
        page.getByRole("navigation").getByRole("button", { name: "Constants" }),
      ).toBeFocused();
      await settled(page);
      await page.setViewportSize(size);
      await expect(region(page, "Constants")).toBeVisible();
      await settled(page);
      await expectFocusWithin(region(page, "Constants"));
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
      await expect(button(page, "Show the constants")).toBeVisible();
      await settled(page);
    }
  });
