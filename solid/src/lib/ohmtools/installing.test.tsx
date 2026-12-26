import { flush } from "solid-js";
import { beforeEach, expect, it, vi } from "vitest";
import {
  catchOffer,
  install,
  isInstalledByHand,
  isOffered,
} from "./installing";

catchOffer();

function offer() {
  const event = Object.assign(
    new Event("beforeinstallprompt", { cancelable: true }),
    { prompt: vi.fn(async () => {}) },
  );
  dispatchEvent(event);
  flush();
  return event;
}

beforeEach(() => {
  dispatchEvent(new Event("appinstalled"));
  flush();
});

it("the browser's offer waits for the app's own button and is good for one use", () => {
  expect(isOffered()).toBe(false);
  const event = offer();
  expect(event.defaultPrevented).toBe(true);
  expect(isOffered()).toBe(true);
  install();
  flush();
  expect(event.prompt).toHaveBeenCalledOnce();
  expect(isOffered()).toBe(false);
  install();
  expect(event.prompt).toHaveBeenCalledOnce();
});

it("an app installed another way is not offered any more", () => {
  offer();
  dispatchEvent(new Event("appinstalled"));
  flush();
  expect(isOffered()).toBe(false);
});

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)";

it.each([
  ["an iPhone", IPHONE, 5, false, true],
  ["an iPad, which calls itself a Mac", MAC, 5, false, true],
  ["a Mac", MAC, 0, false, false],
  ["Android", "Mozilla/5.0 (Linux; Android 16)", 5, false, false],
  ["an iPhone with the app installed", IPHONE, 5, true, false],
])("by hand on %s: %#", (_, userAgent, touchPoints, isStandalone, expected) => {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(userAgent);
  vi.spyOn(navigator, "maxTouchPoints", "get").mockReturnValue(touchPoints);
  vi.spyOn(window, "matchMedia").mockReturnValue({
    matches: isStandalone,
  } as MediaQueryList);
  expect(isInstalledByHand()).toBe(expected);
});
