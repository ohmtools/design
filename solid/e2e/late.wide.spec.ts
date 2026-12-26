import { expect, test } from "@playwright/test";
import { button } from "./test";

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
