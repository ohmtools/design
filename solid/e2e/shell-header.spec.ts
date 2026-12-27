import { button, expect, field, restingBox, test } from "./test";
import { tab, boxOf, rows, taps } from "./shell-header-help";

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

test("with a larger font no tab is cut off either before the views take a row of their own", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "the width alone decides");
  const page = await open("shell-crowded");
  await page.addStyleTag({ content: "html { font-size: 24px }" });
  const seen = new Set<number>();
  for (let width = 1340; width <= 1440; width += 6) {
    await page.setViewportSize({ width, height: 900 });
    seen.add(await rows(page));
    const cutOff = await tab(page, "Field-effect transistor").evaluate(
      (last) => {
        const row = last.closest("[role=tablist]")!.parentElement!;
        let scroller: Element = row;
        while (getComputedStyle(scroller).overflowX !== "auto")
          scroller = scroller.parentElement!;
        return scroller.scrollWidth - scroller.clientWidth;
      },
    );
    expect(cutOff, `${width}px`).toBeLessThanOrEqual(0);
  }
  expect([...seen], "the widths reach from two rows to one").toEqual([2, 1]);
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
  /** Looks out for the next view, holds it on its way and says from where it comes */
  const lookOut = () =>
    page.evaluateHandle(() => {
      const tabs = document.querySelector("[role=tablist]")!;
      const look = async () => {
        for (;;) {
          for (const animation of document.getAnimations()) {
            const movement = animation.effect as KeyframeEffect;
            if (tabs.contains(movement.target)) continue;
            const {
              transform = "none",
              translate = "",
            }: Partial<ComputedKeyframe> = movement.getKeyframes()[0] ?? {};
            const x =
              parseFloat(String(translate)) ||
              new DOMMatrix(String(transform)).m41;
            if (!x) continue;
            animation.pause();
            return x > 0 ? "right" : "left";
          }
          await new Promise(requestAnimationFrame);
        }
      };
      const side = look();
      return { side };
    });
  const goOn = () =>
    page.evaluate(() => document.getAnimations().forEach((one) => one.play()));

  const week = await lookOut();
  await tab(page, "Week").click();
  expect(await week.evaluate(({ side }) => side)).toBe("right");
  const { x, y } = await boxOf(page, "Search");
  await page.mouse.click(x + 10, y + 10);
  await expect(page.getByText("1 searches")).toBeVisible();
  await goOn();
  await expect
    .poll(() => page.evaluate(() => document.getAnimations().length))
    .toBe(0);
  const day = await lookOut();
  await tab(page, "Day").click();
  expect(await day.evaluate(({ side }) => side)).toBe("left");
  await goOn();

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

test("the content does not jump as the app starts: the header has its rows in the first picture", async ({
  open,
  page,
}) => {
  await page.addInitScript(() => {
    const tops = new Set<number>();
    Object.assign(window, { tops });
    const look = () => {
      const main = document.querySelector("main");
      if (main) tops.add(Math.round(main.getBoundingClientRect().top));
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await open("shell");
  await expect(page.getByRole("tablist", { name: "Period" })).toBeVisible();
  await restingBox(page.getByRole("main"));
  const tops = await page.evaluate(
    () => (window as unknown as { tops: Set<number> }).tops.size,
  );
  expect(tops).toBe(1);
});
