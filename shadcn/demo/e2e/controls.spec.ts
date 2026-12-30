import type { Locator, Page } from "@playwright/test";
import { button, expect, restingBox, test } from "./demo";

test.use({ scene: "controls" });

const checkbox = (page: Page, name: string) =>
  page.getByRole("checkbox", { name });

test("a day typed over another is the one typed, though the app skips empty ones", async ({
  demo,
}) => {
  test.fail(true, "React writes the old day back between two keys");
  const day = demo.getByLabel("Day");
  await day.fill("2027-02-03");
  await expect(day).toHaveValue("2027-02-03");
  await day.focus();
  await demo.keyboard.type("01052027");
  await expect(day).toHaveValue("2027-01-05", { timeout: 1000 });
});

test("a checkbox shows what its form sends, after a reset, too", async ({
  demo,
}) => {
  test.fail(true, "Base UI does not listen to reset");
  const news = checkbox(demo, "News");
  const send = button(demo, "Send");
  await news.click();
  await expect(news).not.toBeChecked();
  await send.click();
  await expect(demo.getByText("Sent: off")).toBeVisible();
  await button(demo, "Reset").click();
  await send.click();
  await expect(demo.getByText("Sent: on")).toBeVisible();
  await expect(news).toBeChecked({ timeout: 1000 });
});

test("a checkbox in a locked group is locked, too", async ({ demo }) => {
  test.fail(true, "Base UI's span does not inherit disabled");
  const locked = checkbox(demo, "Locked by its group");
  await locked.click({ force: true });
  await expect(locked).not.toBeChecked({ timeout: 1000 });
  await expect(locked).toBeDisabled({ timeout: 1000 });
});

test("in forced colours the focus has an outline, what is pressed or picked looks different and a popup has a border", async ({
  demo,
}) => {
  test.fail(true, "no rule for forced colours");
  const tab = (name: string) => demo.getByRole("tab", { name });
  const pixel = async (one: Locator) => {
    const { x, y, height } = (await one.boundingBox())!;
    const clip = { x: x + 5, y: y + height / 2, width: 1, height: 1 };
    return (await demo.screenshot({ clip })).toString("base64");
  };
  await demo.emulateMedia({ forcedColors: "active" });
  for (const [on, off] of [
    [button(demo, "Bold"), button(demo, "Italic")],
    [tab("Deutsch"), tab("English")],
  ] as const)
    expect.soft(await pixel(on), String(on)).not.toBe(await pixel(off));
  await demo.keyboard.press("Tab");
  await expect
    .soft(demo.locator(":focus"))
    .toHaveCSS("outline-style", "solid", { timeout: 500 });
  await button(demo, "Far down").click();
  const popup = demo.getByRole("dialog", { name: "Far down" });
  await restingBox(popup);
  await expect
    .soft(popup)
    .toHaveCSS("border-top-width", "1px", { timeout: 500 });
});
