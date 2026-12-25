import type { Page } from "@playwright/test";
import { expectDepth, title } from "./back-help";
import { button, expect, test } from "./test";

const TURNED = { width: 844, height: 390 };
const UPRIGHT = { width: 390, height: 844 };

async function expectNextBackToLeaveTheApp(page: Page) {
  await expectDepth(page, 0);
  await page.goBack();
  await expect(page).toHaveURL("about:blank");
}

test("back leaves a panel's sub view before the panel, and the app only when nothing covers it", async ({
  open,
  step,
}) => {
  test.skip(step !== "narrow", "only phones show a panel as a page");
  const page = await open("back");
  await button(page, "Groups").click();
  await button(page, "Show Robotics").click();
  await expect(title(page, "Robotics")).toBeVisible();
  await expectDepth(page, 2);
  await page.goBack();
  await expect(title(page, "Groups")).toBeVisible();
  await page.goBack();
  await expect(title(page, "Groups")).toBeHidden();
  await expect(page.getByText("The content")).toBeVisible();
  await expectNextBackToLeaveTheApp(page);
});

test("back over two levels at once closes both", async ({ open, step }) => {
  test.skip(step !== "narrow", "only phones show a panel as a page");
  const page = await open("back");
  await button(page, "Groups").click();
  await button(page, "Show Robotics").click();
  await expectDepth(page, 2);
  await page.evaluate(() => history.go(-2));
  await expect(title(page, "Robotics")).toBeHidden();
  await expect(title(page, "Groups")).toBeHidden();
  await expectNextBackToLeaveTheApp(page);
});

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

test("an entry the app adds as its page closes stays, back and forward pass over the page's", async ({
  open,
  step,
}) => {
  test.skip(step !== "narrow", "only phones show a panel as a page");
  const page = await open("back");
  await button(page, "Groups").click();
  await expectDepth(page, 1);
  await button(page, "Show on the map").click();
  await expect(title(page, "Groups")).toBeHidden();
  await expect(page).toHaveURL(/#map$/);
  await page.goBack();
  await expect(page).toHaveURL(/scene=back$/);
  await expectDepth(page, 0);
  await page.goForward();
  await expect(page).toHaveURL(/#map$/);
  await page.goBack();
  await expect(page).toHaveURL(/scene=back$/);
  await expectNextBackToLeaveTheApp(page);
});

// Everything above also holds while things move; what follows only waits less without it.
test.describe("without motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("a popup over a page is a level of its own: back runs its Cancel and the page stays, a question goes before its dialog", async ({
    open,
    step,
  }) => {
    test.skip(step !== "narrow", "only phones show a panel as a page");
    const page = await open("back");
    await button(page, "Groups").click();
    await button(page, "Show Robotics").click();
    await button(page, "Rename").click();
    await button(page, "Delete it instead").click();
    await expect(page.getByText("Delete Robotics?")).toBeVisible();
    await expectDepth(page, 4);
    await page.goBack();
    await expect(page.getByText("Delete Robotics?")).toBeHidden();
    await expect(page.getByText("Rename the group")).toBeVisible();
    await expect(page.getByText("0 renames cancelled")).toBeAttached();
    await page.goBack();
    await expect(page.getByText("Rename the group")).toBeHidden();
    await expect(page.getByText("1 renames cancelled")).toBeVisible();
    await expect(title(page, "Robotics")).toBeVisible();
    await expectDepth(page, 2);
  });

  test("a dialog without a Cancel stays however often back is pressed, and so does the page under it", async ({
    open,
    step,
  }) => {
    test.skip(step !== "narrow", "only phones show a panel as a page");
    const page = await open("back");
    await button(page, "Groups").click();
    await button(page, "Show Robotics").click();
    await button(page, "Update").click();
    await expectDepth(page, 3);
    await page.goBack();
    await page.goBack();
    await expectDepth(page, 1);
    await button(page, "Done").click();
    await expect(page.getByText("An update has to be answered")).toBeHidden();
    await expect(title(page, "Robotics")).toBeVisible();
    await expectDepth(page, 2);
    await page.goBack();
    await expect(title(page, "Groups")).toBeVisible();
  });

  test("a dialog shown as a page runs Cancel, for it covers the screen as any page does", async ({
    open,
    step,
  }) => {
    test.skip(step !== "narrow", "only phones show a dialog as a page");
    const page = await open("back");
    await button(page, "More").click();
    await page.getByText("Import a file").click();
    await expect(title(page, "Import")).toBeVisible();
    await expectDepth(page, 1);
    await page.goBack();
    await expect(title(page, "Import")).toBeHidden();
    await expect(page.getByText("1 cancelled")).toBeVisible();
    await expectNextBackToLeaveTheApp(page);
  });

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

  test("forward brings no closed page back and stays where it was", async ({
    open,
    step,
  }) => {
    test.skip(step !== "narrow", "the same wherever there are pages");
    const page = await open("back");
    await button(page, "Help").click();
    await expectDepth(page, 1);
    await page.goBack();
    await expect(title(page, "Help")).toBeHidden();
    await page.goForward();
    await expectDepth(page, 0);
    await expect(title(page, "Help")).toBeHidden();
    await expectNextBackToLeaveTheApp(page);
  });

  test("a reload with a page open leaves none of its entries behind", async ({
    open,
    step,
  }) => {
    test.skip(step !== "narrow", "the same wherever there are pages");
    const page = await open("back");
    await button(page, "Groups").click();
    await button(page, "Show Robotics").click();
    await expectDepth(page, 2);
    await page.reload();
    await expect(page.getByText("The content")).toBeVisible();
    await expect(title(page, "Robotics")).toBeHidden();
    await expectNextBackToLeaveTheApp(page);
  });

  test("a popup that closes as the app reloads does not call the reload off by taking its entry back", async ({
    open,
    step,
  }) => {
    test.skip(step !== "narrow", "the same wherever there are pages");
    const page = await open("back");
    await button(page, "Settings").click();
    await page.getByRole("button", { name: "General" }).click();
    await button(page, "Reset").click();
    await expectDepth(page, 3);
    await button(page, "Reset all").click();
    await expect(page.getByText("The content")).toBeVisible();
    await expect(title(page, "General")).toBeHidden();
    await expectNextBackToLeaveTheApp(page);
  });

  test("a page open from the start is a level once the person has touched it", async ({
    open,
    step,
  }) => {
    test.skip(step !== "narrow", "the same wherever there are pages");
    const page = await open("back&help");
    await page.getByText("How it works").click();
    await expectDepth(page, 1);
    await page.goBack();
    await expect(title(page, "Help")).toBeHidden();
    await expectNextBackToLeaveTheApp(page);
  });

  test("a link that closes its popup is followed, and back from there finds the page still open", async ({
    open,
    step,
  }) => {
    test.skip(step !== "narrow", "only phones show a panel as a page");
    const page = await open("back");
    await button(page, "Groups").click();
    await button(page, "Share").click();
    await page.getByRole("link", { name: "Shared groups" }).click();
    await expect(page.getByText("Shared groups")).toBeHidden();
    await expect(page).toHaveURL(/#shared$/);
    await page.goBack();
    await expect(page).toHaveURL(/scene=back$/);
    await expectDepth(page, 1);
    await expect(title(page, "Groups")).toBeVisible();
    await page.goBack();
    await expect(title(page, "Groups")).toBeHidden();
    await expectNextBackToLeaveTheApp(page);
  });

  test("the address and the state the app writes under a page outlive it, and the app hears of no move", async ({
    open,
    step,
  }) => {
    test.skip(step !== "narrow", "the same wherever there are pages");
    const page = await open("back");
    const heard = await page.evaluateHandle(() => {
      const events: string[] = [];
      for (const type of ["popstate", "hashchange"])
        addEventListener(type, () => events.push(type));
      return events;
    });
    for (const way of ["arrow", "back"]) {
      await button(page, "Help").click();
      await expectDepth(page, 1);
      await page.evaluate(
        (to) => history.replaceState({ at: to }, "", `#${to}`),
        way,
      );
      if (way === "back") await page.goBack();
      else await button(page, "Back").click();
      await expect(title(page, "Help")).toBeHidden();
      await expectDepth(page, 0);
      expect(new URL(page.url()).hash).toBe(`#${way}`);
      expect(await page.evaluate(() => history.state)).toEqual({ at: way });
    }
    expect(await heard.jsonValue()).toEqual([]);
  });

  test("a panel's page gives its entry back as a turn makes a sheet of it, and is a level again after the next", async ({
    open,
    step,
  }) => {
    test.skip(step !== "narrow", "only a phone changes from a page to a sheet");
    const page = await open("back");
    await button(page, "Groups").click();
    await expectDepth(page, 1);
    await page.setViewportSize(TURNED);
    await expect(button(page, "Close")).toBeVisible();
    await expectDepth(page, 0);
    await page.setViewportSize(UPRIGHT);
    await title(page, "Groups").click();
    await expectDepth(page, 1);
    await page.goBack();
    await expect(title(page, "Groups")).toBeHidden();
    await expectNextBackToLeaveTheApp(page);
  });

  test("what was opened over a panel lies over the sheet a turn makes of it, too, and is left first", async ({
    open,
    step,
  }) => {
    test.skip(step !== "narrow", "only a phone changes from a page to a sheet");
    const page = await open("back");
    const dialog = page.getByRole("dialog", { name: "Rename the group" });
    await button(page, "Groups").click();
    await button(page, "Show Robotics").click();
    await button(page, "Rename").click();
    await expect(dialog).toBeVisible();
    await page.setViewportSize(TURNED);
    await button(dialog, "Delete it instead").click();
    await button(page, "Keep").click();
    await expect(page.getByText("Delete Robotics?")).toBeHidden();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(title(page, "Robotics")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(title(page, "Robotics")).toBeHidden();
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
