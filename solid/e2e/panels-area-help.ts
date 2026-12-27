import type { Page } from "@playwright/test";
import { button, expect, test as base } from "./test";

export const test = base.extend<{ area: Page }>({
  area: async ({ open }, use) => use(await open("panels-area")),
});

export const sections = (page: Page) =>
  page.getByRole("navigation", { name: "Settings" });

export const showSettings = async (page: Page) => {
  await button(page, "Settings").click();
  await expect(sections(page)).toBeVisible();
};
