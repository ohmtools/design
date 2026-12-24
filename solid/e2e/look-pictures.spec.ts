import type { Page } from "@playwright/test";
import { button, expect, test } from "./test";
import { enter, leave, OPEN, resize, settled } from "./look-checks";

test.skip(process.env.DEMO === "react", "the pictures show the Solid version");
test.skip(!!process.env.CI, "another machine draws the fonts differently");
test.skip(
  ({ step, browserName }) => step !== "wide" || browserName !== "chromium",
  "a picture per browser would say nothing new, and each is a file to look at",
);
test.use({ contextOptions: { reducedMotion: "reduce" } });

const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1440, height: 900 };
type Scheme = "light" | "dark";

async function show(page: Page, size: typeof PHONE, colorScheme: Scheme) {
  await page.emulateMedia({ colorScheme });
  await resize(page, size);
}

// Fonts are drawn a little differently from machine to machine.
const picture = (page: Page, name: string) =>
  expect.soft(page).toHaveScreenshot(`${name}.png`, { maxDiffPixelRatio: 0.005 });

test("the controls look as they did, on the page and on the glass", async ({ page, open }) => {
  await page.clock.setFixedTime(new Date("2026-12-24T12:00:00"));
  await open("look-kit");
  await show(page, { width: 1440, height: 1900 }, "light");
  await picture(page, "kit-light");
  await page.getByRole("tab", { name: "Deutsch" }).click();
  await page.getByRole("tab", { name: "Deutsch" }).blur();
  await show(page, { width: 390, height: 3900 }, "dark");
  await picture(page, "kit-phone-dark");
});

test("what opens over the page looks as it did, on phones and on desktops", async ({ demo }) => {
  for (const [name, size, colorScheme] of [
    ["menu", PHONE, "light"],
    ["question", PHONE, "dark"],
    ["settings", PHONE, "light"],
    ["select", DESKTOP, "light"],
    ["panel", DESKTOP, "light"],
    ["settings", DESKTOP, "dark"],
    // Last: leaving it brings a toast.
    ["dialog", DESKTOP, "dark"],
  ] as const) {
    await show(demo, size, colorScheme);
    await enter(demo, OPEN[name]);
    await picture(demo, `${name}-${size === PHONE ? "phone" : "desktop"}-${colorScheme}`);
    await leave(demo, OPEN[name]);
  }
});

test("the page with a toast looks as it did, on a phone", async ({ demo }) => {
  await show(demo, PHONE, "light");
  await button(demo, "Actions").click();
  await demo.getByText("Delete an item").click();
  await expect(button(demo, "Undo")).toBeVisible();
  await settled(demo);
  await picture(demo, "toast-phone-light");
});
