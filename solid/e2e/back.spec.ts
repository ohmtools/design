import type { Page } from "@playwright/test";
import { expectDepth, title } from "./back-help";
import { button, expect, test } from "./test";

async function expectNextBackToLeaveTheApp(page: Page) {
  await expectDepth(page, 0);
  await page.goBack();
  await expect(page).toHaveURL("about:blank");
}

test("a page closed another way takes its entry back, so no back press does nothing", async ({
  open,
  step,
}) => {
  test.skip(step === "wide", "no pages of their own there");
  const page = await open("back");
  const close = {
    arrow: () => button(page, "Back").click(),
    Esc: () => page.keyboard.press("Escape"),
    app: () => button(page, "Search instead").click(),
  };
  for (const way of Object.values(close)) {
    await button(page, "Help").click();
    await expect(title(page, "Help")).toBeVisible();
    await expectDepth(page, 1);
    await way();
    await expect(title(page, "Help")).toBeHidden();
    await expectDepth(page, 0);
  }
  await expectNextBackToLeaveTheApp(page);
});

// Everything above also holds while things move; what follows only waits less without it.
test.describe("without motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("the settings opened from a panel close before it, what is asked over them first", async ({
    open,
    step,
  }) => {
    test.skip(step === "wide", "the settings are a dialog there");
    const page = await open("back");
    await button(page, "Groups").click();
    await button(page, "Open the settings").click();
    await page.getByRole("button", { name: "General" }).click();
    await button(page, "Reset").click();
    await expect(page.getByText("Reset everything?")).toBeVisible();
    await expectDepth(page, 4);
    await page.goBack();
    await expect(page.getByText("Reset everything?")).toBeHidden();
    await expect(title(page, "General")).toBeVisible();
    await page.goBack();
    await expect(title(page, "Settings")).toBeVisible();
    await page.goBack();
    await expect(title(page, "Settings")).toBeHidden();
    await expect(title(page, "Groups")).toBeVisible();
    if (step === "narrow") {
      await page.goBack();
      await expect(title(page, "Groups")).toBeHidden();
    }
    await expectNextBackToLeaveTheApp(page);
  });

  test("beside a sidebar, a sheet or a popup the content stays in sight, so back means the app", async ({
    open,
    step,
  }) => {
    const page = await open("back");
    if (step !== "narrow") {
      await button(page, "Groups").click();
      await expect(title(page, "Groups")).toBeVisible();
    }
    if (step === "wide") {
      await button(page, "Settings").click();
      await expect(title(page, "Settings")).toBeVisible();
    }
    if (step === "narrow") {
      await button(page, "Subjects").click();
      await expect(page.getByText("All subjects")).toBeVisible();
    }
    await expectNextBackToLeaveTheApp(page);
  });

  test("a question asked as the settings close lies over the sheet that comes back from under them", async ({
    open,
    step,
  }) => {
    test.skip(step !== "compact", "only there a panel is a sheet");
    const page = await open("back");
    await button(page, "Groups").click();
    await button(page, "Open the settings").click();
    await page.getByRole("button", { name: "General" }).click();
    await button(page, "Delete all groups").click();
    await expect(page.getByText("Delete all groups?")).toBeVisible();
    await expect(title(page, "General")).toBeHidden();
    await button(page, "Keep them").click();
    await expect(page.getByText("Delete all groups?")).toBeHidden();
    await button(page, "Show Robotics").click();
    await expect(title(page, "Robotics")).toBeVisible();
  });
});
