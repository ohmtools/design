import { button, expect, field, test } from "./test";
import { expectDepth } from "./back-help";
import { popup, restingBox } from "./popup-help";

// Nothing here is about movement, and waiting for it would take half of the time.
test.use({ contextOptions: { reducedMotion: "reduce" } });

test("a dialog with `page` fills a phone's screen, its buttons in sight, and stays a dialog elsewhere", async ({
  open,
  step,
}) => {
  test.skip(step === "compact", "the same as on wide screens");
  const page = await open("popup-page");
  const dialog = popup(page, "New trip");
  const back = dialog.getByRole("button", { name: /^Back/ });
  await button(page, "Plan a trip").click();
  const box = await restingBox(dialog);
  const { width, height } = page.viewportSize()!;
  if (step === "wide") {
    expect(box.width).toBeLessThan(500);
    await expect(button(dialog, "Close")).toBeVisible();
    await expect(back).toHaveCount(0);
    return;
  }
  expect(box).toEqual({ x: 0, y: 0, width, height });
  await expect(dialog).toHaveAccessibleDescription(
    "Where it goes and what to take along.",
  );
  await expect(field(dialog, "Destination")).not.toBeFocused();
  await page.keyboard.press("PageDown");
  await expect(page.getByText("Thing 1", { exact: true })).not.toBeInViewport();
  await expect(page.getByText("New trip", { exact: true })).toBeInViewport();
  await expect(button(dialog, "Create")).toBeInViewport({ ratio: 1 });
  await back.click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText("1 cancelled")).toBeVisible();
  await button(page, "Plan a trip").click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByText("2 cancelled")).toBeVisible();
});

test("a dialog with `page` lies over what it was opened from, a popup or a panel's page, and leaves it there", async ({
  open,
  step,
}) => {
  test.skip(step !== "narrow", "elsewhere it is a dialog like the others");
  const page = await open("popup-page");
  const dialog = popup(page, "New trip");
  for (const [opener, under] of [
    ["Tools", "Plan from here"],
    ["Notes", "Plan from the notes"],
  ] as const) {
    await button(page, opener).click();
    await button(page, under).click();
    await restingBox(dialog);
    await field(dialog, "Destination").fill("Rome");
    // By a key: a click so soon at the same place is the second half of a double press.
    await button(dialog, "Cancel").press("Enter");
    await expect(dialog).toBeHidden();
    await expect(button(page, under)).toBeInViewport();
    await page.keyboard.press("Escape");
    await expect(button(page, under)).toBeHidden();
  }
  await expect(page.getByText("2 cancelled")).toBeVisible();
});

test("the browser's back leaves a dialog's page before the popover it was opened from", async ({
  open,
  step,
}) => {
  test.skip(step !== "narrow", "elsewhere it is a dialog like the others");
  const page = await open("popup-page");
  await button(page, "Tools").click();
  await button(page, "Plan from here").click();
  await restingBox(popup(page, "New trip"));
  await expectDepth(page, 2);
  await page.goBack();
  await expect(popup(page, "New trip")).toBeHidden();
  await expect(page.getByText("1 cancelled")).toBeAttached();
  await expect(popup(page, "Tools")).toBeVisible();
});
