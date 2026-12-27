import { test } from "./panels-help";
import { button, expect, restingBox } from "./test";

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

test("a text the keyboard could scroll is let go as it leaves the page", async ({
  panels: page,
}) => {
  await page.evaluate(() => {
    const text = document.createElement("div");
    text.dataset.coverScroller = "";
    text.style.cssText = "height: 50px; overflow: auto; position: relative";
    text.textContent = "Line ".repeat(9999);
    document.body.append(text);
    Object.assign(window, { text: new WeakRef(text) });
  });
  await button(page, "Groups").focus();
  await page.keyboard.press("Tab");
  await expect(button(page, "Notes")).toBeFocused();
  await page.evaluate(() =>
    document.querySelector("body > [data-cover-scroller]")!.remove(),
  );
  await page.keyboard.press("Tab");
  await page.requestGC();
  const isKept = await page.evaluate(() => {
    const { text } = window as unknown as { text: WeakRef<Element> };
    return text.deref() !== undefined;
  });
  expect(isKept).toBe(false);
});

test("a panel's title stays whole with the distances between lines and paragraphs that WCAG 1.4.12 asks for", async ({
  panels: page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addStyleTag({
    content:
      "* { line-height: 1.5 !important } p { margin-bottom: 2em !important }",
  });
  await button(page, "Groups").click();
  const title = page.getByRole("heading", { name: "Groups", exact: true });
  await expect(title).toBeVisible();
  expect((await restingBox(title)).y).toBeGreaterThanOrEqual(0);
});
