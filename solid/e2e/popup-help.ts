import { expect, type Locator, type Page } from "@playwright/test";

const anyOf = (inside: Page | Locator, roles: Parameters<Page["getByRole"]>[0][], name: string) =>
  roles
    .map((role) => inside.getByRole(role, { name, exact: true }))
    .reduce((all, one) => all.or(one))
    .first();

/** Whatever a popup is on this step: which role a phone's drawer has is up to the version */
export const popup = (page: Page, name: string) =>
  anyOf(page, ["dialog", "alertdialog", "menu", "listbox"], name);

export const entry = (inside: Page | Locator, name: string) =>
  anyOf(inside, ["menuitem", "menuitemradio", "option", "button"], name);

/** A select's field */
export const select = (inside: Page | Locator, name: string) =>
  inside.getByRole("combobox", { name, exact: true });

/** Resolves as soon as nothing moves: these tests open some hundred popups */
export async function restingBox(one: Locator) {
  await expect(one).toBeVisible();
  await one.evaluate(
    (element) =>
      new Promise<void>((rests) => {
        let [last, same] = ["", 0];
        const look = () => {
          const box = JSON.stringify(element.getBoundingClientRect());
          same = box === last && document.getAnimations().length === 0 ? same + 1 : 0;
          last = box;
          if (same > 2) rests();
          else requestAnimationFrame(look);
        };
        look();
      }),
  );
  return (await one.boundingBox())!;
}

/** The window's corner: no popup reaches it, and what lies there does nothing */
export const pressBeside = (page: Page) => page.mouse.click(3, 3);

export async function expectInWindow(page: Page, { x, y, width, height }: Box) {
  const window = page.viewportSize()!;
  expect(x).toBeGreaterThanOrEqual(0);
  expect(y).toBeGreaterThanOrEqual(0);
  expect(x + width).toBeLessThanOrEqual(window.width);
  expect(y + height).toBeLessThanOrEqual(window.height);
}
type Box = { x: number; y: number; width: number; height: number };

/** One finger down the screen, in Chromium: WebKit takes no real touches from Playwright */
export async function pull(page: Page, from: number, by: number, { rests = false } = {}) {
  const client = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", y?: number) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: y === undefined ? [] : [{ x: 195, y }],
    });
  const frame = () => page.evaluate(() => new Promise(requestAnimationFrame));
  await send("touchStart", from);
  for (let i = 1; i <= 10; i++) {
    await send("touchMove", from + (by * i) / 10);
    await frame();
  }
  for (let i = 0; rests && i < 20; i++) {
    await send("touchMove", from + by - (i % 2));
    await frame();
  }
  await send("touchEnd");
  await client.detach();
}
