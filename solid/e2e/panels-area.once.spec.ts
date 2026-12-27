import { showSettings, test } from "./panels-area-help";
import { expect } from "./test";

// Faster, and nothing is missed: how things move is in panels-motion.spec.ts.
test.use({ contextOptions: { reducedMotion: "reduce" } });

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
