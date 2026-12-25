import type { Page } from "@playwright/test";
import { expect } from "./test";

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
