import type { Locator, Page } from "@playwright/test";
import { restingBox, test as base } from "./test";

export const test = base.extend<{ panels: Page }>({
  panels: async ({ open }, use) => use(await open("panels")),
});

/** A page of its own and a sidebar are regions, a sheet is a dialog */
export const panel = (page: Page, name: string) =>
  page
    .getByRole("region", { name, exact: true })
    .or(page.getByRole("dialog", { name, exact: true }));

export const width = async (element: Locator) =>
  Math.round((await restingBox(element)).width);

export const hasFocus = (element: Locator) =>
  element.evaluate((one) => one.contains(document.activeElement));
