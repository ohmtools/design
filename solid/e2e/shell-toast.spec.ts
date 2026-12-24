import type { Page } from "@playwright/test";
import { button, expect, field, restingBox, test } from "./test";

/** The toast's own box: the outermost one around its text that has a border */
async function toastBox(page: Page, text: string) {
  const title = page.getByText(text, { exact: true });
  await restingBox(title);
  return title.evaluate((element) => {
    let box = element;
    while (parseFloat(getComputedStyle(box).borderTopWidth) === 0) box = box.parentElement!;
    const { left, right, top, bottom } = box.getBoundingClientRect();
    return { left, right, top, bottom };
  });
}

test("a toast is in the corner at the bottom right, on phones as wide as the screen above the bar", async ({
  open,
  step,
}) => {
  const page = await open("shell");
  await button(page, "Copy link").click();
  const toast = await toastBox(page, "Link copied");
  const { width, height } = page.viewportSize()!;
  if (step === "narrow") {
    const comment = await restingBox(field(page, "Comment"));
    const tabs = await restingBox(page.getByRole("tablist"));
    expect(toast.left).toBeLessThanOrEqual(16);
    expect(width - toast.right).toBeLessThanOrEqual(16);
    expect(toast.bottom).toBeLessThan(tabs.y);
    expect(toast.bottom).toBeGreaterThan(comment.y - 16);
  } else {
    expect(toast.left).toBeGreaterThan(width / 2);
    expect(width - toast.right).toBeLessThanOrEqual(24);
    expect(height - toast.bottom).toBeLessThanOrEqual(24);
  }
});

test("on a page over the bar a toast stands on that page's own bar, not above the covered one", async ({
  open,
  step,
}) => {
  test.skip(step !== "narrow", "only phones have pages over the bar");
  const page = await open("shell");
  await button(page, "Long form").click();
  await button(page, "Check entry").click();
  const toast = await toastBox(page, "Entry checked");
  const check = await restingBox(button(page, "Check entry"));
  expect(toast.bottom).toBeLessThan(check.y);
  expect(check.y - toast.bottom).toBeLessThan(48);
  await page.goBack();
  const tabs = page.getByRole("tablist", { name: "Period" });
  await expect(tabs).toBeVisible();
  await expect
    .poll(async () => (await toastBox(page, "Entry checked")).bottom)
    .toBeLessThan((await tabs.boundingBox())!.y);
});

test("a toast raised in a dialog lies over it, and pressing its button leaves the dialog open", async ({
  open,
}) => {
  const page = await open("shell");
  await button(page, "New entry").click();
  await field(page, "Room").fill("101");
  await button(page, "Check entry").click();
  await button(page, "Understood").click();
  await expect(page.getByText("Entry checked")).toBeHidden();
  await expect(field(page, "Room")).toHaveValue("101");
});

test("a screen reader finds the app's name as the one heading of the first level and hears of toasts in a region the app has named", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "the same on every step");
  const page = await open("shell");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(["Planner"]);
  const region = page.getByRole("region", { name: /^Messages/ });
  await expect(region).toBeAttached();
  await button(page, "Copy link").click();
  await expect(region.getByText("Link copied")).toBeVisible();
  const spoken = "[aria-live], [role=status], [role=alert]";
  expect(
    await region
      .getByText("Link copied")
      .evaluate((text, spoken) => text.closest(spoken) !== null, spoken),
  ).toBe(true);
});

test("a toast goes by itself, but not while the pointer is on it", async ({ open, step }) => {
  test.skip(step !== "wide", "only a mouse rests on something");
  const page = await open("shell");
  const toast = page.getByText("Gone soon");
  await button(page, "Short message").click();
  await toast.hover();
  await page.evaluate(() => new Promise((done) => setTimeout(done, 1500)));
  await expect(toast).toBeVisible();
  await page.mouse.move(400, 400);
  await expect(toast).toBeHidden();
});

test("a toast with the id of one in sight takes its place", async ({ open, step }) => {
  test.skip(step !== "wide", "the same on every step");
  const page = await open("shell");
  await button(page, "Fail").click();
  await expect(page.getByText("Failed 1 times")).toBeVisible();
  await button(page, "Fail").click();
  await expect(page.getByText("Failed 2 times")).toBeVisible();
  await expect(page.getByText("Failed 1 times")).toBeHidden();
});

test("the app hears of a toast put away, but not when its action was taken", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "the same on every step");
  const page = await open("shell");
  const toast = page.getByText("New version");
  await button(page, "Look for updates").click();
  await button(page, "Reload").click();
  await expect(toast).toBeHidden();
  await expect(page.getByText("Update done")).toBeVisible();
  await button(page, "Look for updates").click();
  await expect(toast).toBeVisible();
  await page.getByRole("button", { name: /^Close/ }).click();
  await expect(toast).toBeHidden();
  await expect(page.getByText("Update put off")).toBeVisible();
});

test("a toast without a button to close it can be swiped away, down as well as to the right", async ({
  open,
  step,
}) => {
  test.skip(step === "compact", "the same place as on wide screens");
  const page = await open("shell");
  for (const [right, down] of [
    [150, 0],
    [0, 80],
  ] as const) {
    await button(page, "Fail").click();
    const toast = page.getByText(/^Failed/);
    await restingBox(toast);
    const { left, top } = await toastBox(page, await toast.innerText());
    await page.mouse.move(left + 6, top + 6);
    await page.mouse.down();
    await page.mouse.move(left + 6 + right, top + 6 + down, { steps: 10 });
    await page.mouse.up();
    await expect(toast).toBeHidden();
  }
});

test("a toast's button works with the keyboard, which goes on where it was", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "keyboards belong to large screens");
  const page = await open("shell");
  const opener = button(page, "Look for updates");
  await opener.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("New version")).toBeVisible();
  const reload = button(page, "Reload");
  const reached = () => reload.evaluate((element) => element === document.activeElement);
  for (let tabs = 0; tabs < 20 && !(await reached()); tabs++) await page.keyboard.press("Tab");
  await expect(reload).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Update done")).toBeVisible();
  await expect(reload).toBeHidden();
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
});

test("a toast is set in the app's type, not in the system's", async ({ open, step }) => {
  test.skip(step !== "wide", "the same on every step");
  const page = await open("shell");
  await button(page, "Copy link").click();
  const type = (text: string) =>
    page.getByText(text).evaluate((element) => {
      const { fontFamily, fontSize } = getComputedStyle(element);
      return { app: fontFamily === getComputedStyle(document.body).fontFamily, fontSize };
    });
  expect(await type("Link copied")).toEqual({ app: true, fontSize: "14px" });
  expect(await type("Paste it anywhere")).toEqual({ app: true, fontSize: "12px" });
});
