import { entry, select } from "./popup-help";
import { button, expect, restingBox, test, toast } from "./test";

test("a menu's action takes effect at once and its toast undoes it", async ({
  demo,
}) => {
  await button(demo, "Actions").click();
  await demo.getByText("Delete an item").click();
  await expect(demo.getByText("2 items")).toBeVisible();
  await button(demo, "Undo").click();
  await expect(demo.getByText("3 items")).toBeVisible();
});

test("a question asks before what cannot be undone, and leaving it keeps everything", async ({
  demo,
}) => {
  const ask = async () => {
    await button(demo, "Actions").click();
    await demo.getByText("Delete all").click();
    await expect(demo.getByText("Delete all items?")).toBeVisible();
  };
  await ask();
  await demo.keyboard.press("Escape");
  await expect(demo.getByText("Delete all items?")).toBeHidden();
  await expect(demo.getByText("3 items")).toBeVisible();
  await ask();
  await button(demo, "Delete").click();
  await expect(demo.getByText("0 items")).toBeVisible();
});

test("a dialog counts only with its main button, Esc runs Cancel", async ({
  demo,
}) => {
  const dialog = demo.getByRole("dialog", { name: "New item" });
  await button(demo, "New item").click();
  await expect(dialog).toBeVisible();
  await demo.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(toast(demo, "Cancelled")).toBeVisible();
  await expect(demo.getByText("3 items")).toBeVisible();
  await button(demo, "New item").click();
  await button(demo, "Create").click();
  await expect(demo.getByText("4 items")).toBeVisible();
});

test("a popup is a drawer on the bottom edge on phones, at its place elsewhere", async ({
  demo,
  step,
}) => {
  await button(demo, "Details").click();
  const popup = demo.getByRole("dialog", { name: "Details" });
  await expect(popup).toContainText("Room 101");
  const box = await restingBox(popup);
  const { width, height } = demo.viewportSize()!;
  if (step === "narrow") {
    expect(box.width).toBe(width);
    expect(box.y + box.height).toBeGreaterThanOrEqual(height);
  } else {
    expect(box.width).toBeLessThan(width / 2);
    expect(box.y + box.height).toBeLessThan(height);
  }
});

test("closing a popup gives the focus back to its button", async ({ demo }) => {
  const details = button(demo, "Details");
  await details.focus();
  await demo.keyboard.press("Enter");
  await expect(demo.getByText("Room 101")).toBeVisible();
  await demo.keyboard.press("Escape");
  await expect(demo.getByText("Room 101")).toBeHidden();
  await expect(details).toBeFocused();
});

test("a select shows what was picked", async ({ demo }) => {
  await select(demo, "Size").click();
  await entry(demo, "Large").click();
  await expect(demo.getByText("Medium").filter({ visible: true })).toHaveCount(
    0,
  );
  await expect(demo.getByText("Large").filter({ visible: true })).toHaveCount(
    1,
  );
});

for (const [name, opener, isOpenAgain] of [
  ["dialog", "Open the dialog", true],
  ["popover", "Open the popover", true],
  ["question", "Open the question", false],
  ["page editor", "Edit", false],
] as const)
  test(`an error leaves the app's view for errors usable though a ${name} is open, which the next try has ${isOpenAgain ? "" : "not "}open`, async ({
    open,
  }) => {
    const page = await open("failing");
    const popup = page.getByRole(
      name === "question" ? "alertdialog" : "dialog",
    );
    await button(page, opener).click();
    await restingBox(popup);
    await button(popup, "Break").click();
    await expect(page.getByText("Something went wrong")).toBeVisible();
    await expect(popup).toHaveCount(0);
    await button(page, "Reported 0").click();
    await expect(button(page, "Reported 1")).toBeVisible();
    await expect(page.locator("html")).not.toHaveCSS("overflow", "hidden");
    await button(page, "Try again").click();
    if (isOpenAgain) {
      await expect(button(popup, "Break")).toBeVisible();
      await page.keyboard.press("Escape");
    }
    await expect(popup).toHaveCount(0);
    await button(page, opener).click();
    await expect(popup).toBeVisible();
  });
