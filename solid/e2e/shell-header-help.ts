import type { Page } from "@playwright/test";
import { button, restingBox } from "./test";

export const tab = (page: Page, name: string) =>
  page.getByRole("tab", { name, exact: true });

export const boxOf = async (page: Page, name: string) =>
  (await button(page, name).boundingBox())!;

/** Resolves with how many rows the header has once a resize has settled */
export async function rows(page: Page) {
  const tabs = await restingBox(page.getByRole("tablist"));
  const settings = await boxOf(page, "Settings");
  return tabs.y >= settings.y + settings.height ? 2 : 1;
}

export const taps = (page: Page, name: string) =>
  tab(page, name).evaluate((element) => {
    const { left, right, top, bottom } = element.getBoundingClientRect();
    return element.contains(
      document.elementFromPoint((left + right) / 2, (top + bottom) / 2) as Node,
    );
  });
