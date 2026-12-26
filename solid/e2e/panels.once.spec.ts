import { test } from "./panels-help";
import { button, expect } from "./test";

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("a panel that is closed is let go: opening it often does not fill the memory", async ({
  panels: page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    const seen: WeakRef<Element>[] = [];
    Object.assign(window, { seen });
    new MutationObserver((records) => {
      for (const { addedNodes } of records)
        for (const one of addedNodes)
          if (one instanceof Element && one.matches("[data-cover]"))
            seen.push(new WeakRef(one));
    }).observe(document.body, { childList: true, subtree: true });
  });
  for (let times = 0; times < 20; times++) {
    await button(page, "Map").click();
    await button(page, "Back").click();
    await expect(page.locator("[data-cover]")).toHaveCount(0);
    // Two presses at one place are no double press.
    await page.waitForTimeout(500);
  }
  await page.requestGC();
  const kept = await page.evaluate(() => {
    const { seen } = window as unknown as { seen: WeakRef<Element>[] };
    return [seen.length, seen.filter((one) => one.deref()).length];
  });
  expect(kept[0]).toBe(20);
  // The controls used last are remembered, and with them what they were in.
  expect(kept[1]).toBeLessThan(10);
});
