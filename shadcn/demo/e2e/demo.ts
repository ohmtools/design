import {
  expect,
  test as base,
  type Locator,
  type Page,
} from "@playwright/test";

export { expect };
export type Step = "narrow" | "compact" | "wide";

export const test = base.extend<{
  step: Step;
  scene: string;
  demo: Page;
}>({
  step: async ({}, use, info) => use(info.project.name as Step),
  scene: ["", { option: true }],
  demo: async ({ page, scene }, use) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(String(error)));
    page.on("console", (message) => {
      if (message.type() === "error" || message.type() === "warning")
        problems.push(message.text());
    });
    await page.goto(scene && `?scene=${scene}`);
    await expect(page.getByRole("main")).toBeVisible();
    await use(page);
    expect(problems).toEqual([]);
  },
});

export const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
export const field = (page: Page, name: string) =>
  page.getByRole("textbox", { name, exact: true });

/** Resolves once the element has stopped moving */
export async function restingBox(element: Locator) {
  await expect(element).toBeVisible();
  let last = "";
  await expect
    .poll(async () => {
      const box = JSON.stringify(await element.boundingBox());
      const rests = box === last;
      last = box;
      return rests;
    })
    .toBe(true);
  return (await element.boundingBox())!;
}
