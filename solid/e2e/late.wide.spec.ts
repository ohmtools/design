import { expect, test } from "@playwright/test";
import { button, toast } from "./test";

test("a menu pressed while its code does not come opens as soon as it does", async ({
  page,
}) => {
  let isDown = true;
  let refused = 0;
  await page.route(/popup-menu-parts/, (route) => {
    if (!isDown) return route.continue();
    refused++;
    return route.abort();
  });
  await page.goto("/?scene=panels");
  await button(page, "Actions").click();
  await expect.poll(() => refused).toBeGreaterThan(0);
  isDown = false;
  await expect(page.getByText("Add ten")).toBeVisible({ timeout: 15_000 });
});

test("where a part will not come any more, the page is offered anew and has it", async ({
  page,
}) => {
  let isDown = true;
  // One that others import, too: WebKit does not ask for it a second time.
  await page.route(/dropdown-menu/, (route) =>
    isDown ? route.abort() : route.continue(),
  );
  await page.goto("/?scene=late");
  await button(page, "Actions").click();
  const missing = toast(page, "Part of the app is missing.");
  await expect(missing).toBeVisible({ timeout: 15_000 });
  isDown = false;
  await button(page, "Reload").click();
  await expect(missing).toBeHidden();
  await button(page, "Actions").click();
  await expect(page.getByText("Add ten")).toBeVisible();
});
