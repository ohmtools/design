import { button, expect, field, test } from "./test";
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
  await button(page, "Plan a trip").click();
  const box = await restingBox(dialog);
  const { width, height } = page.viewportSize()!;
  if (step === "wide") {
    expect(box.width).toBeLessThan(500);
    await expect(button(dialog, "Close")).toBeVisible();
    await expect(button(dialog, "Back to the trips")).toHaveCount(0);
    return;
  }
  expect(box).toEqual({ x: 0, y: 0, width, height });
  await expect(dialog).toHaveAccessibleDescription("Where it goes and what to take along.");
  await expect(field(dialog, "Destination")).not.toBeFocused();
  await page.keyboard.press("PageDown");
  await expect(page.getByText("Thing 1", { exact: true })).not.toBeInViewport();
  await expect(page.getByText("New trip", { exact: true })).toBeInViewport();
  await expect(button(dialog, "Create")).toBeInViewport({ ratio: 1 });
  await button(dialog, "Back to the trips").click();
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
    await button(dialog, "Cancel").click();
    await expect(dialog).toBeHidden();
    await expect(button(page, under)).toBeInViewport();
    await page.keyboard.press("Escape");
    await expect(button(page, under)).toBeHidden();
  }
  await expect(page.getByText("2 cancelled")).toBeVisible();
});
