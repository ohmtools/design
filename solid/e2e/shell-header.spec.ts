import type { Page } from "@playwright/test";
import { button, expect, field, restingBox, test, toast } from "./test";

const PHONE = { width: 390, height: 844 };
const PHONE_SIDEWAYS = { width: 844, height: 390 };
const SMALL_PHONE_SIDEWAYS = { width: 568, height: 320 };

const tab = (page: Page, name: string) =>
  page.getByRole("tab", { name, exact: true });
const boxOf = async (page: Page, name: string) =>
  (await button(page, name).boundingBox())!;

/** Resolves with how many rows the header has once a resize has settled */
async function rows(page: Page) {
  const tabs = await restingBox(page.getByRole("tablist"));
  const settings = await boxOf(page, "Settings");
  return tabs.y >= settings.y + settings.height ? 2 : 1;
}

const taps = (page: Page, name: string) =>
  tab(page, name).evaluate((element) => {
    const { left, right, top, bottom } = element.getBoundingClientRect();
    return element.contains(
      document.elementFromPoint((left + right) / 2, (top + bottom) / 2) as Node,
    );
  });

test("the view's controls stand beside the tabs, those only phones need on phones alone", async ({
  open,
  step,
}) => {
  const page = await open("shell");
  const tabs = await restingBox(page.getByRole("tablist", { name: "Period" }));
  const filter = await restingBox(field(page, "Filter"));
  if (step === "narrow") {
    const comment = await restingBox(field(page, "Comment"));
    expect(tabs.y).toBeGreaterThan(comment.y + comment.height);
    expect(filter.y).toBeGreaterThan(tabs.y + tabs.height);
    await expect(button(page, "Today")).toBeInViewport({ ratio: 1 });
  } else {
    expect(filter.x).toBeGreaterThan(tabs.x + tabs.width);
    expect(filter.y).toBeLessThan(tabs.y + tabs.height);
    await expect(button(page, "Today")).toBeHidden();
  }
});

test("a phone without anything to switch has no empty bar: content and toasts reach the bottom, one raised as the app starts, too", async ({
  open,
  step,
}) => {
  test.skip(step !== "narrow", "only phones have a bar at the bottom");
  const page = await open("shell-bare");
  const { y, height } = await restingBox(page.getByRole("main"));
  expect(y + height).toBe(PHONE.height);
  const welcome = await restingBox(toast(page, "Welcome back"));
  expect(PHONE.height - welcome.y - welcome.height).toBeLessThan(48);
});

test("what is typed in the view's controls and its focus stay when the phone is turned", async ({
  open,
  step,
}) => {
  test.skip(
    step !== "narrow",
    "the views change their place only where the step changes",
  );
  const page = await open("shell");
  const filter = field(page, "Filter");
  await filter.fill("exam");
  for (const turned of [PHONE_SIDEWAYS, PHONE]) {
    await page.setViewportSize(turned);
    await expect(button(page, "Today")).toBeVisible({
      visible: turned === PHONE,
    });
    await expect(filter).toBeFocused();
    await expect(filter).toHaveValue("exam");
  }
});

test("a field left before the turn does not get the focus back, it would open the keyboard", async ({
  open,
  step,
}) => {
  test.skip(
    step !== "narrow",
    "the views change their place only where the step changes",
  );
  const page = await open("shell");
  const filter = field(page, "Filter");
  await filter.focus();
  await page.getByRole("heading", { name: "Day view" }).click();
  await expect(filter).not.toBeFocused();
  await page.setViewportSize(PHONE_SIDEWAYS);
  await expect(button(page, "Today")).toBeHidden();
  await expect(filter).not.toBeFocused();
});

test("the views take a second row where one does not hold them, never lie over the buttons, and the way there does not matter", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "the width alone decides");
  const page = await open("shell-crowded");
  const seen: Record<number, number[]> = {};
  for (const width of [1100, 900, 800, 900, 1100]) {
    await page.setViewportSize({ width, height: 900 });
    (seen[width] ??= []).push(await rows(page));
    expect(await taps(page, "Field-effect transistor")).toBe(true);
    const { x, width: size } = await boxOf(page, "Settings");
    expect(x + size).toBeLessThanOrEqual(width);
  }
  expect(seen).toEqual({ 1100: [1, 1], 900: [2, 2], 800: [2] });
});

test("a short screen keeps one row, the views scroll in it with the picked tab in sight", async ({
  open,
  step,
}) => {
  test.skip(step !== "narrow", "only a phone's screen is short");
  const page = await open("shell-crowded");
  await tab(page, "Field-effect transistor").click();
  await page.setViewportSize(SMALL_PHONE_SIDEWAYS);
  await expect.poll(() => taps(page, "Field-effect transistor")).toBe(true);
  expect(await rows(page)).toBe(1);
  expect(await taps(page, "All")).toBe(false);
});

test("on a phone a long name gives way to the buttons", async ({
  open,
  step,
}) => {
  test.skip(
    step !== "narrow",
    "from compact on the app shortens its name itself",
  );
  const page = await open("shell-crowded");
  const name = await restingBox(
    page.getByText("Semiconductors in the winter semester"),
  );
  const first = await boxOf(page, "Language");
  const last = await boxOf(page, "Settings");
  expect(name.x + name.width).toBeLessThanOrEqual(first.x);
  expect(last.x + last.width).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test("tabs too long for a phone's bar share its width: the short one is whole, the long ones are cut", async ({
  open,
  step,
}) => {
  test.skip(step !== "narrow", "only a phone's bar is this narrow");
  const page = await open("shell-crowded");
  await page.setViewportSize({ width: 360, height: 740 });
  const list = await restingBox(page.getByRole("tablist"));
  expect(list.x + list.width).toBeLessThanOrEqual(360);
  const cut = async (name: string) => {
    const { x, width } = (await tab(page, name).boundingBox())!;
    expect(x).toBeGreaterThanOrEqual(list.x);
    expect(x + width).toBeLessThanOrEqual(list.x + list.width);
    const text = await tab(page, name).getByText(name).boundingBox();
    const whole = await page.evaluate((name) => {
      const probe = document.body.appendChild(document.createElement("span"));
      probe.style.cssText =
        "position:fixed;white-space:nowrap;font-size:14px;font-weight:500";
      probe.textContent = name;
      const { width } = probe.getBoundingClientRect();
      probe.remove();
      return width;
    }, name);
    return text!.width < whole - 1;
  };
  expect(await cut("All")).toBe(false);
  expect(await cut("Diode characteristic")).toBe(true);
  expect(await cut("Field-effect transistor")).toBe(true);
});

test("the mark lies on the picked tab, also after other labels have moved it", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "the same on every step");
  const page = await open("shell-crowded");
  const marked = () =>
    page.getByRole("tablist").evaluate(async (list) => {
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      const picked = list
        .querySelector("[role=tab][aria-selected=true]")!
        .getBoundingClientRect();
      const filled = [...list.querySelectorAll("*")].filter(
        (one) => getComputedStyle(one).backgroundColor !== "rgba(0, 0, 0, 0)",
      );
      return filled.map((one) => {
        const { x, width } = one.getBoundingClientRect();
        return (
          Math.abs(x - picked.x) <= 1 && Math.abs(width - picked.width) <= 1
        );
      });
    });
  await expect.poll(marked).toEqual([true]);
  await tab(page, "Bipolar transistor").click();
  await expect.poll(marked).toEqual([true]);
  await button(page, "Language").click();
  await expect(tab(page, "Bipolartransistor")).toBeVisible();
  expect(await marked()).toEqual([true]);
});

test("a view comes in from the side its tab lies on, clicks count meanwhile, and for less motion it is there at once", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "the same on every step");
  const page = await open("shell");
  const comesFrom = () =>
    page.evaluate(() => {
      const tabs = document.querySelector("[role=tablist]")!;
      for (const { effect } of document.getAnimations()) {
        const movement = effect as KeyframeEffect;
        if (tabs.contains(movement.target)) continue;
        const {
          transform = "none",
          translate = "",
        }: Partial<ComputedKeyframe> = movement.getKeyframes()[0] ?? {};
        const x =
          parseFloat(String(translate)) || new DOMMatrix(String(transform)).m41;
        if (x) return x > 0 ? "right" : "left";
      }
    });
  await tab(page, "Week").click();
  await expect.poll(comesFrom).toBe("right");
  const { x, y } = await boxOf(page, "Search");
  await page.mouse.click(x + 10, y + 10);
  await expect(page.getByText("1 searches")).toBeVisible();
  expect(await comesFrom()).toBe("right");
  await expect
    .poll(() => page.evaluate(() => document.getAnimations().length))
    .toBe(0);
  await tab(page, "Day").click();
  await expect.poll(comesFrom).toBe("left");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect
    .poll(() => page.evaluate(() => document.getAnimations().length))
    .toBe(0);
  const longest = page.evaluate(async () => {
    let longest = 0;
    const until = performance.now() + 500;
    while (performance.now() < until) {
      for (const { effect } of document.getAnimations())
        longest = Math.max(
          longest,
          Number(effect!.getComputedTiming().endTime),
        );
      await new Promise(requestAnimationFrame);
    }
    return longest;
  });
  await tab(page, "Month").click();
  await expect(page.getByRole("heading", { name: "Month view" })).toBeVisible();
  expect(await longest).toBeLessThanOrEqual(1);
});

test("header, bar and toasts keep clear of the camera, the corners and the home indicator", async ({
  open,
  step,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "only Chromium can pretend to have safe areas",
  );
  test.skip(step !== "narrow", "only phones have them");
  const page = await open("shell");
  const cdp = await page.context().newCDPSession(page);
  const cutOff = (
    insets: Record<"top" | "bottom" | "left" | "right", number>,
  ) => cdp.send("Emulation.setSafeAreaInsetsOverride", { insets });

  await cutOff({ top: 60, bottom: 40, left: 0, right: 0 });
  await expect
    .poll(async () => (await boxOf(page, "Settings")).y)
    .toBeGreaterThanOrEqual(60);
  const today = await restingBox(button(page, "Today"));
  expect(today.y + today.height).toBeLessThanOrEqual(PHONE.height - 40);

  await page.setViewportSize(PHONE_SIDEWAYS);
  await cutOff({ top: 0, bottom: 40, left: 60, right: 60 });
  await expect
    .poll(async () => (await page.getByText("Planner").last().boundingBox())!.x)
    .toBe(60);
  await button(page, "Copy link").click();
  const copied = await restingBox(toast(page, "Link copied"));
  expect(copied.y + copied.height).toBeLessThan(PHONE_SIDEWAYS.height - 40);
  const settings = await boxOf(page, "Settings");
  expect(settings.x + settings.width / 2).toBeLessThanOrEqual(
    PHONE_SIDEWAYS.width - 60,
  );
});
