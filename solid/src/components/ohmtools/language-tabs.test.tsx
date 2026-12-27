import { render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { languageName } from "~/lib/ohmtools/language-name";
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

test("on a phone every language of an app with many can be seen or scrolled to", async () => {
  await page.viewport(360, 800);
  render(() => (
    <main class="overflow-x-hidden p-4">
      <LanguageTabs
        label="Language"
        locales={["de", "en", "fr", "es", "it", "pt"]}
        value="de"
        onValueChange={() => {}}
      />
    </main>
  ));
  const list = page.getByRole("tablist").element();
  const reach = list.getBoundingClientRect();
  const first = tab("Deutsch").element().getBoundingClientRect();
  expect(first.left).toBeGreaterThanOrEqual(Math.max(0, reach.left));
});

test("in a row wider than the screen the picked language is in view, also one picked later", async () => {
  await page.viewport(360, 800);
  const [locale, setLocale] = createSignal("pt");
  render(() => (
    <main class="overflow-x-hidden p-4">
      <LanguageTabs
        label="Language"
        locales={["de", "en", "fr", "es", "it", "pt"]}
        value={locale()}
        onValueChange={() => {}}
      />
    </main>
  ));
  const isInView = (name: string) => {
    const reach = page.getByRole("tablist").element().getBoundingClientRect();
    const { left, right } = tab(name).element().getBoundingClientRect();
    return left >= reach.left && right <= reach.right;
  };
  await expect.poll(() => isInView(languageName("pt"))).toBe(true);
  expect(isInView("Deutsch")).toBe(false);
  flush(() => void setLocale("de"));
  await expect.poll(() => isInView("Deutsch")).toBe(true);
});
