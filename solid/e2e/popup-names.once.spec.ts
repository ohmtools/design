import type { Page } from "@playwright/test";
import { button, expect, test } from "./test";
import { entry, popup, select } from "./popup-help";

// Nothing here is about movement, and waiting for it would take half of the time.
test.use({ contextOptions: { reducedMotion: "reduce" } });

const isShown = (page: Page, text: string) =>
  page
    .getByText(text, { exact: true })
    .evaluateAll((all) =>
      all.some((one) => one.getBoundingClientRect().width > 2),
    );

for (const [step, width] of [
  ["narrow", 390],
  ["wide", 1440],
] as const)
  test.describe(`on a ${step} screen`, () => {
    test.use({ viewport: { width, height: 844 } });

    test("what opens a popup says so, and whether it is open", async ({
      open,
    }) => {
      const page = await open("popup-lists");
      const openers = {
        "File actions": page.getByText("Actions", { exact: true }),
        Day: page.locator("#day"),
      };
      for (const [name, opener] of Object.entries(openers)) {
        await expect(opener).toHaveAttribute(
          "aria-haspopup",
          /menu|listbox|dialog/,
        );
        await expect(opener).toHaveAttribute("aria-expanded", "false");
        await opener.click();
        await expect(popup(page, name)).toBeVisible();
        await expect(opener).toHaveAttribute("aria-expanded", "true");
        await page.keyboard.press("Escape");
        await expect(opener).toHaveAttribute("aria-expanded", "false");
      }
    });

    test("a popup and its groups have names, which a drawer also shows unless the app hides the title", async ({
      open,
    }) => {
      const page = await open("popup-lists");
      await button(page, "Actions").click();
      await expect(popup(page, "File actions")).toBeVisible();
      const group = { name: "Export", exact: true };
      await expect(
        page.getByRole("group", group).or(page.getByRole("list", group)),
      ).toBeVisible();
      expect(await isShown(page, "Export")).toBe(true);
      expect(await isShown(page, "File actions")).toBe(step === "narrow");
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: /^Picked/ }).click();
      await expect(popup(page, "Country")).toBeVisible();
      expect(await isShown(page, "Country")).toBe(false);
    });

    test("the picked entry of a menu with ticks and of a select is told apart without the tick, too", async ({
      open,
    }) => {
      const page = await open("popup-lists");
      for (const [name, opener] of [
        ["Country", page.getByRole("button", { name: /^Picked/ })],
        ["Day", select(page, "Day")],
      ] as const) {
        await opener.click();
        const says = (n: number) =>
          entry(popup(page, name), `${name} ${n}`).evaluate((one) =>
            ["aria-current", "aria-checked", "aria-selected"].some(
              (says) => one.getAttribute(says) === "true",
            ),
          );
        expect(await Promise.all([39, 40, 41].map(says))).toEqual([
          false,
          true,
          false,
        ]);
        await page.keyboard.press("Escape");
        await expect(popup(page, name)).toBeHidden();
      }
    });

    test("a dialog and a question are announced with their title and their description", async ({
      open,
    }) => {
      const page = await open("popup-dialogs");
      await button(page, "Edit item").click();
      const dialog = page.getByRole("dialog", { name: "Edit item" });
      await expect(dialog).toHaveAccessibleDescription(
        "What it is called and how big it is.",
      );
      await button(dialog, "Delete item").click();
      const question = popup(page, "Delete the item?");
      await expect(question).toHaveAccessibleDescription(
        "It cannot be brought back.",
      );
      if (step === "wide") await expect(question).toHaveRole("alertdialog");
    });
  });
