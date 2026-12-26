import type { Page } from "@playwright/test";
import { button, expect, restingBox, test, toast } from "./test";

/** The toast's own box: the outermost one around its text that has a border */
async function toastBox(page: Page, text: string) {
  const title = toast(page, text);
  await restingBox(title);
  return title.evaluate((element) => {
    let box = element;
    while (parseFloat(getComputedStyle(box).borderTopWidth) === 0)
      box = box.parentElement!;
    const { left, right, top, bottom } = box.getBoundingClientRect();
    return { left, right, top, bottom };
  });
}

test("a screen reader finds the app's name as the one heading of the first level and hears of toasts in a region with a name", async ({
  open,
}) => {
  const page = await open("shell");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(["Planner"]);
  await button(page, "Copy link").click();
  const region = page.getByRole("region", {
    name: /^(Messages|Notifications)/,
  });
  await expect(region.getByText("Link copied")).toBeVisible();
  const spoken = page.locator("[aria-live], [role=status], [role=alert]");
  await expect(spoken.filter({ hasText: "Link copied" })).toBeAttached();
});

test("a toast with the id of one in sight takes its place", async ({
  open,
}) => {
  const page = await open("shell");
  await button(page, "Fail").click();
  await expect(toast(page, "Failed 1 times")).toBeVisible();
  await button(page, "Fail").click();
  await expect(toast(page, "Failed 2 times")).toBeVisible();
  await expect(toast(page, "Failed 1 times")).toBeHidden();
});

test("the app hears of a toast put away, but not when its action was taken", async ({
  open,
}) => {
  const page = await open("shell");
  const version = toast(page, "New version");
  await button(page, "Look for updates").click();
  await toastBox(page, "New version");
  await button(page, "Reload").click();
  await expect(version).toBeHidden();
  await expect(page.getByText("Update done")).toBeVisible();
  await button(page, "Look for updates").click();
  await toastBox(page, "New version");
  await page.getByRole("button", { name: /^Close/ }).click();
  await expect(version).toBeHidden();
  await expect(page.getByText("Update put off")).toBeVisible();
});

test("a toast is set in the app's type, not in the system's", async ({
  open,
}) => {
  const page = await open("shell");
  await button(page, "Copy link").click();
  const type = (text: string) =>
    toast(page, text).evaluate((element) => {
      const { fontFamily, fontSize } = getComputedStyle(element);
      return {
        app: fontFamily === getComputedStyle(document.body).fontFamily,
        fontSize,
      };
    });
  expect(await type("Link copied")).toEqual({ app: true, fontSize: "14px" });
  expect(await type("Paste it anywhere")).toEqual({
    app: true,
    fontSize: "12px",
  });
});
