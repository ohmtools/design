import {
  expect,
  test as base,
  type Locator,
  type Page,
} from "@playwright/test";

export { expect };
export type Step = "narrow" | "compact" | "wide";

// WebKit does not know the first yet and says the second when a busy machine loads the styles late.
const IGNORED =
  /interactive-widget|was preloaded using link preload but not used/;

/** Opens `/?scene=<name>` and waits until it shows; without a name the main demo */
export type Open = (scene?: string) => Promise<Page>;

export const test = base.extend<{ step: Step; open: Open; demo: Page }>({
  step: async ({}, use, info) => use(info.project.name.split("-")[1] as Step),
  open: async ({ page }, use) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(String(error)));
    page.on("console", (message) => {
      const text = message.text();
      if (["error", "warning"].includes(message.type()) && !IGNORED.test(text))
        problems.push(text);
    });
    // Firefox keeps no entry of a tab's first page, so back could not leave the app.
    await page.goto("about:blank");
    await use(async (scene) => {
      await page.goto(scene ? `/?scene=${scene}` : "/");
      await expect(page.locator("body > *").first()).toBeAttached();
      return page;
    });
    expect(problems).toEqual([]);
  },
  demo: async ({ open }, use) => {
    const page = await open();
    await expect(page.getByRole("tab", { name: "Popups" })).toBeVisible();
    await use(page);
  },
});

export const button = (page: Page | Locator, name: string) =>
  page.getByRole("button", { name, exact: true });
export const field = (page: Page | Locator, name: string) =>
  page.getByRole("textbox", { name, exact: true });

/** Has it, or something in it, the focus? */
export const hasFocus = (element: Locator) =>
  element.evaluate((one) => one.contains(document.activeElement));

/** What a toast says. For screen readers its text may stand a second time in a hidden live region. */
export const toast = (page: Page, text: string | RegExp) =>
  page
    .locator("body > :not([data-ui-sdk-announcer])")
    .getByText(text, { exact: true });

/** Resolves as soon as nothing moves any more */
export async function restingBox(one: Locator) {
  await expect(one).toBeVisible();
  await one.evaluate(
    (element) =>
      new Promise<void>((rests) => {
        let [last, same] = ["", 0];
        const look = () => {
          const box = JSON.stringify(element.getBoundingClientRect());
          same =
            box === last && document.getAnimations().length === 0
              ? same + 1
              : 0;
          last = box;
          if (same > 2) rests();
          else requestAnimationFrame(look);
        };
        look();
      }),
  );
  return (await one.boundingBox())!;
}
