import type { Page } from "@playwright/test";
import { button, expect, test as base } from "./test";

const test = base.extend<{ area: Page }>({
  area: async ({ open }, use) => use(await open("panels-area")),
});

// Faster, and nothing is missed: how things move is in panels-motion.spec.ts.
test.use({ contextOptions: { reducedMotion: "reduce" } });

const sections = (page: Page) =>
  page.getByRole("navigation", { name: "Settings" });

const showSettings = async (page: Page) => {
  await button(page, "Settings").click();
  await expect(sections(page)).toBeVisible();
};

test("each language is named in itself and marked as such, so a screen reader pronounces it right", async ({
  area,
}) => {
  await showSettings(area);
  const german = area.getByRole("tab", { name: "Deutsch" });
  await expect(german).toHaveAttribute("lang", "de");
  await expect(area.getByRole("tab", { name: "English" })).toHaveAttribute(
    "lang",
    "en",
  );
  await german.click();
  await expect(german).toHaveAttribute("aria-selected", "true");
});
