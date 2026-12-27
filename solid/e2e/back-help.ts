import type { Locator, Page } from "@playwright/test";
import { expect, hasFocus } from "./test";

export const title = (page: Page, name: string) =>
  page.getByRole("heading", { name, exact: true });

/**
 * How many entries of the app lie under the one shown: one for each open level. They come and go a
 * moment after what is open, so wait for them before going back.
 */
export const expectDepth = (page: Page, depth: number) =>
  expect
    .poll(() =>
      page.evaluate(
        () =>
          (
            window as unknown as {
              navigation: { currentEntry: { index: number } };
            }
          ).navigation.currentEntry.index,
      ),
    )
    .toBe(depth);

export async function expectNextBackToLeaveTheApp(page: Page) {
  await expectDepth(page, 0);
  await page.goBack();
  await expect(page).toHaveURL("about:blank");
}

export const expectFocusWithin = (element: Locator) =>
  expect.poll(() => hasFocus(element)).toBe(true);

/** The key stays down: the browser repeats it */
export async function holdEscape(page: Page) {
  for (let i = 0; i < 5; i++) await page.keyboard.down("Escape");
  await page.keyboard.up("Escape");
}
