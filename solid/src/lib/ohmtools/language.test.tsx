import { createLocalStorage } from "@ui-sdk/core";
import { createMemo, createRoot, flush } from "solid-js";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createLanguage, languageOf } from "./language";

const KEY = "language-of-test";
const storage = createLocalStorage(KEY);
const { language, chooseLanguage } = createLanguage(KEY);

const forget = () => {
  storage.remove();
  flush();
};
beforeEach(forget);
afterEach(forget);

it("is the one chosen, else the device's first one that the apps speak, else English", () => {
  expect(languageOf("de", ["en-GB"])).toBe("de");
  expect(languageOf(null, ["fr-FR", "de-AT", "en"])).toBe("de");
  expect(languageOf("fr", ["EN-us"])).toBe("en");
  expect(languageOf(null, ["fr"])).toBe("en");
  expect(languageOf(null, [])).toBe("en");
});

it("asks the device again where the browser leaves the list of its languages empty", () => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue([]);
  vi.spyOn(navigator, "language", "get").mockReturnValue("de-AT");
  expect(createLanguage(KEY).language()).toBe("de");
});

it.each([
  ["while the page is open", new Event("languagechange")],
  [
    "while it sleeps in the history",
    new PageTransitionEvent("pageshow", { persisted: true }),
  ],
])("follows the device all at once as its languages change %s", (_, event) => {
  const languages = vi.spyOn(navigator, "languages", "get");
  const speak = (language: string) => {
    languages.mockReturnValue([language]);
    dispatchEvent(event);
    flush();
  };
  const shown = createRoot(() => createMemo(language));
  for (const one of ["de", "en", "de"]) {
    speak(one);
    expect([shown(), language()]).toEqual([one, one]);
  }
  languages.mockRestore();
  dispatchEvent(event);
  flush();
});

it("chosen it is stored", () => {
  chooseLanguage("de");
  flush();
  expect(language()).toBe("de");
  expect(localStorage.getItem(KEY)).toBe("de");
  chooseLanguage("en");
  flush();
  expect(language()).toBe("en");
});

it("a page that comes back from the history has the language chosen in another tab meanwhile", () => {
  chooseLanguage("de");
  // As another tab does it while this page sleeps: nothing says so here.
  localStorage.setItem(KEY, "en");
  dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
  flush();
  expect(language()).toBe("en");
});

it("changes where nothing can be stored, too", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  const other = languageOf(null, navigator.languages) === "de" ? "en" : "de";
  chooseLanguage(other);
  flush();
  expect(language()).toBe(other);
  expect(localStorage.getItem(KEY)).toBeNull();
});
