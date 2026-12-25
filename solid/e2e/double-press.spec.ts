import type { Locator, Page } from "@playwright/test";
import { settled } from "./look-checks";
import { popup, restingBox } from "./popup-help";
import { button, expect, field, type Step, test } from "./test";

/** Many people press everything twice. The second press goes where the first one went, whatever is there by then. */
async function pressTwice(page: Page, step: Step, one: Locator, pause = 0) {
  const { x, y, width, height } = await restingBox(one);
  const at = [x + Math.min(width / 2, 60), y + height / 2] as const;
  const press = () =>
    step === "wide" ? page.mouse.click(...at) : page.touchscreen.tap(...at);
  await press();
  await page.waitForTimeout(pause);
  await press();
  await settled(page);
}

for (const pause of [0, 100])
  test(`a dialog opened by two presses, ${pause} ms apart, stays open and keeps the focus`, async ({
    open,
    step,
  }) => {
    const page = await open("popup-dialogs");
    for (const name of ["Edit item", "Terms"]) {
      await pressTwice(page, step, button(page, name), pause);
      await expect(popup(page, name)).toBeVisible();
      await expect(page.locator("[data-popup]:focus-within")).toHaveCount(1);
      await expect(page.getByText("0 cancelled")).toBeAttached();
      await page.reload();
    }
  });

test("a popover opened by two presses stays open", async ({ open, step }) => {
  const page = await open("popup-dialogs");
  await pressTwice(page, step, button(page, "Quick settings"));
  await expect(popup(page, "Quick settings")).toBeVisible();
});

test("two presses on what opens the settings leave them open", async ({
  open,
  step,
}) => {
  const page = await open("panels-area");
  await pressTwice(page, step, button(page, "Show the constants"));
  await expect(page.getByText("Constant 1", { exact: true })).toBeVisible();
});

test("two presses on a section in the settings' list change nothing in it", async ({
  open,
  step,
}) => {
  test.skip(step === "wide", "there the section stands beside the list");
  const page = await open("panels-area");
  await button(page, "Settings").click();
  await pressTwice(page, step, page.getByRole("button", { name: /^General/ }));
  await expect(page.getByRole("heading", { name: "General" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "English" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

test("two presses on a sheet's close button do not open the settings, whose button lies under it", async ({
  demo,
  step,
}) => {
  test.skip(step !== "compact", "only a sheet covers the header's buttons");
  await button(demo, "Notes").click();
  await expect(field(demo, "Note")).toBeVisible();
  await pressTwice(demo, step, button(demo, "Close"));
  await expect(field(demo, "Note")).toBeHidden();
  await expect(demo.getByRole("heading", { name: "Settings" })).toBeHidden();
});

test("two presses beside a question do not leave the dialog under it, too", async ({
  open,
}) => {
  const page = await open("popup-dialogs");
  await button(page, "Edit item").click();
  await button(page, "Delete item").click();
  await restingBox(popup(page, "Delete the item?"));
  await page.mouse.dblclick(3, 3);
  await expect(popup(page, "Delete the item?")).toBeHidden();
  await expect(popup(page, "Edit item")).toBeVisible();
  await expect(page.getByText("1 cancelled")).toBeAttached();
});
