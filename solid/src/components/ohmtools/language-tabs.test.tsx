import { render } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { LanguageTabs } from "./language-tabs";

const tab = (name: string) => page.getByRole("tab", { name, exact: true });

test("a picked language is a wish: the tabs show the one the app has", async () => {
  const [locale, setLocale] = createSignal<"de" | "en">("en");
  const pick = vi.fn();
  render(() => (
    <LanguageTabs
      label="Language"
      locales={["de", "en"]}
      value={locale()}
      onValueChange={pick}
    />
  ));
  await tab("Deutsch").click();
  expect(pick).toHaveBeenCalledExactlyOnceWith("de");
  await expect.element(tab("English")).toHaveAttribute("aria-selected", "true");
  setLocale("de");
  await expect.element(tab("Deutsch")).toHaveAttribute("aria-selected", "true");
});
