import type { Page } from "@playwright/test";
import { button, expect, field, restingBox, test } from "./test";

test("an app can ask for the step and the input, and the style sheet gives the same answer", async ({
  open,
  step,
}) => {
  const page = await open("shell-steps");
  if (step !== "wide") {
    await expect(page.getByText(/^Script/)).toHaveText(
      `Script: ${step}, coarse`,
    );
    return;
  }
  for (const [width, height, script, styles] of [
    [639, 900, "narrow", "narrow"],
    [640, 900, "compact", "compact"],
    [599, 598, "compact, short", "compact, short"],
    [1023, 900, "compact", "compact"],
    [1024, 1366, "wide", "wide"],
    [1133, 577, "wide, short", "wide, short"],
    [1600, 900, "wide, two panels", "wide"],
  ] as const) {
    await page.setViewportSize({ width, height });
    const [first, ...rest] = script.split(", ");
    const short = rest.includes("short") ? ", short" : "";
    const two = rest.includes("two panels") ? ", two panels" : "";
    await expect(page.getByText(/^Script/)).toHaveText(
      `Script: ${first}${short}, hover${two}`,
    );
    expect(await page.getByText(/^Style sheet/).innerText()).toBe(
      `Style sheet: ${styles}`,
    );
  }
});

test("dark mode never flashes white: the page is dark before the app has loaded", async ({
  page,
  step,
}) => {
  test.skip(step !== "wide", "the same on every step");
  await page.route(/\.[jt]sx?(\?|$)|@vite/, (route) =>
    route.request().url().endsWith("/dark.js")
      ? route.continue()
      : route.abort(),
  );
  const ground = async () => {
    const shot = (
      await page.screenshot({ clip: { x: 0, y: 0, width: 8, height: 8 } })
    ).toString("base64");
    return page.evaluate(async (shot) => {
      const bytes = Uint8Array.from(atob(shot), (one) => one.charCodeAt(0));
      const picture = await createImageBitmap(
        new Blob([bytes], { type: "image/png" }),
      );
      const canvas = new OffscreenCanvas(8, 8).getContext("2d")!;
      canvas.drawImage(picture, 0, 0);
      return canvas.getImageData(4, 4, 1, 1).data[0];
    }, shot);
  };
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  expect(await ground()).toBeLessThan(40);
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  expect(await ground()).toBe(255);
});

test("the browser's own bars have the colour of the ground, in both modes", async ({
  open,
  page,
  step,
}) => {
  test.skip(step !== "narrow", "phones and tablets colour them");
  await open("shell");
  const colours = () =>
    page.evaluate(() => {
      const wanted = [
        ...document.querySelectorAll<HTMLMetaElement>("meta[name=theme-color]"),
      ].find(({ media }) => !media || matchMedia(media).matches);
      const probe = document.createElement("i");
      probe.style.color = wanted?.content ?? "";
      return [
        probe.style.color,
        getComputedStyle(document.body).backgroundColor,
      ];
    });
  for (const [colorScheme, ground] of [
    ["light", "rgb(255, 255, 255)"],
    ["dark", "rgb(0, 0, 0)"],
  ] as const) {
    await page.emulateMedia({ colorScheme });
    await expect.poll(colours).toEqual([ground, ground]);
  }
});

test("a finger cannot pull the page itself, iOS would take a swipe to the side for that pull", async ({
  open,
  step,
}) => {
  test.skip(step !== "narrow", "only fingers pull");
  const page = await open("shell-steps");
  const pull = await page.evaluate(() =>
    [document.documentElement, document.body].map(
      (one) => getComputedStyle(one).overscrollBehavior,
    ),
  );
  expect(pull).toEqual(["none", "none"]);
});

test("what slides in from the side makes the document no wider, or a finger could push the app aside", async ({
  open,
  step,
}) => {
  test.skip(step === "wide", "only fingers push");
  const page = await open("back");
  const widest = page.evaluate(async () => {
    let widest = 0;
    const until = performance.now() + 700;
    while (performance.now() < until) {
      widest = Math.max(widest, document.documentElement.scrollWidth);
      await new Promise(requestAnimationFrame);
    }
    return widest;
  });
  await button(page, "Groups").click();
  expect(await widest).toBe(page.viewportSize()!.width);
});

const KEYBOARD = 336;

/** What a browser tells the page as the on-screen keyboard comes: Playwright has none */
const showKeyboard = (page: Page, height: number) =>
  page.evaluate((height) => {
    const viewport = window.visualViewport!;
    Object.defineProperty(viewport, "height", {
      configurable: true,
      get: () => innerHeight - height,
    });
    viewport.dispatchEvent(new Event("resize"));
  }, height);

test("a field the on-screen keyboard covers is lifted above it, in the page and in a dialog", async ({
  open,
  step,
}) => {
  test.skip(step === "wide", "only touch screens have such a keyboard");
  const page = await open("shell");
  const { height } = page.viewportSize()!;
  const bottom = async (name: string) => {
    const box = await restingBox(field(page, name));
    return box.y + box.height;
  };
  const before = await bottom("Comment");
  expect(before).toBeGreaterThan(height - KEYBOARD);
  await field(page, "Comment").focus();
  await showKeyboard(page, KEYBOARD);
  await expect
    .poll(() => bottom("Comment"))
    .toBeLessThanOrEqual(height - KEYBOARD);
  await field(page, "Comment").blur();
  await showKeyboard(page, 0);
  await expect.poll(() => bottom("Comment")).toBe(before);

  await button(page, "New entry").click();
  await field(page, "Room").focus();
  const taller = step === "narrow" ? KEYBOARD : 640;
  expect(await bottom("Room")).toBeGreaterThan(height - taller);
  await showKeyboard(page, taller);
  await expect.poll(() => bottom("Room")).toBeLessThanOrEqual(height - taller);
});

test("what scrolls to the end of a phone's screen ends above the home indicator", async ({
  open,
  step,
  browserName,
}) => {
  test.skip(
    step !== "narrow" || browserName !== "chromium",
    "only phones have one, and only Chromium can pretend to",
  );
  // Far higher than a real one: then everything here has to scroll.
  const INDICATOR = 700;
  for (const [scene, press, last] of [
    ["panels-area", "Settings", "About v1.2.3"],
    ["panels-area", "Show the constants", "Constant 40"],
    ["back", "Groups", "Show on the map"],
    ["back", "Help", "Search instead"],
    ["popup-dialogs", "Edit item", "Cancel"],
    ["popup-page", "Plan a trip", "Cancel"],
  ] as const) {
    const page = await open(scene);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setSafeAreaInsetsOverride", {
      insets: { bottom: INDICATOR },
    });
    await button(page, press).click();
    const end = button(page, last).or(page.getByText(last, { exact: true }));
    await expect(end).toBeVisible();
    const room = () =>
      end.evaluate((one) => {
        let box = one;
        while (!/auto|scroll/.test(getComputedStyle(box).overflowY))
          box = box.parentElement!;
        box.scrollTop = box.scrollHeight;
        return innerHeight - one.getBoundingClientRect().bottom;
      });
    await expect.poll(room, last).toBeGreaterThanOrEqual(INDICATOR);
  }
});

test("what is folded away says so, opens with the keyboard and goes at once", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "the same on every step");
  const page = await open("shell");
  await expect(page.getByText("Written down")).toBeVisible();
  const details = button(page, "Details");
  await expect(details).toHaveAttribute("aria-expanded", "false");
  await details.focus();
  await page.keyboard.press("Enter");
  await expect(details).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("Everything in detail")).toBeVisible();
  await page.keyboard.press("Enter");
  const shown = await page.evaluate(
    () =>
      new Promise((done) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() =>
            done(document.body.innerText.includes("Everything in")),
          ),
        ),
      ),
  );
  expect(shown).toBe(false);
  await expect(details).toBeFocused();
});

test("the link to the source code names itself and leaves the app open", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "the same on every step");
  const page = await open("shell");
  const link = page.getByRole("link", { name: "Source code" });
  await expect(link).toHaveAttribute(
    "href",
    "https://github.com/ohmtools/design",
  );
  await expect(link).toHaveAttribute("target", "_blank");
});

test("a tooltip names an icon button under the mouse and with the keyboard, never under a finger", async ({
  open,
  step,
}) => {
  test.skip(step === "compact", "a touch screen as the phone is");
  const page = await open("shell");
  const tip = page.getByText("Search", { exact: true });
  if (step === "narrow") {
    await button(page, "Search").tap();
    await expect(page.getByText("1 searches")).toBeVisible();
    await expect(tip).toBeHidden();
    return;
  }
  await button(page, "Search").hover();
  await expect(tip).toBeVisible();
  await page.mouse.move(400, 400);
  await expect(tip).toBeHidden();
  await field(page, "Filter").focus();
  await page.keyboard.press("Tab");
  await expect(button(page, "Search")).toBeFocused();
  await expect(tip).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tip).toBeHidden();
});
