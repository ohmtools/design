import { afterEach, expect, test, vi } from "vitest";
import { followColorScheme } from "./color-scheme";

const root = document.documentElement;
afterEach(() => root.classList.remove("dark"));

test("paper is light, also from a device in dark mode, which is dark again after it", () => {
  vi.spyOn(window, "matchMedia").mockReturnValue(
    Object.assign(new EventTarget(), { matches: true }) as MediaQueryList,
  );
  const isDark = () => root.classList.contains("dark");
  followColorScheme();
  expect(isDark()).toBe(true);
  dispatchEvent(new Event("beforeprint"));
  expect(isDark()).toBe(false);
  dispatchEvent(new Event("afterprint"));
  expect(isDark()).toBe(true);
});
