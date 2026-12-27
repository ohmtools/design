import type { Page } from "@playwright/test";
import { restingBox, toast } from "./test";

/** The toast's own box: the outermost one around its text that has a border */
export async function toastBox(page: Page, text: string) {
  const title = toast(page, text);
  await restingBox(title);
  return title.evaluate((element) => {
    let box = element;
    while (parseFloat(getComputedStyle(box).borderTopWidth) === 0)
      box = box.parentElement!;
    const { left, right, top, bottom } = box.getBoundingClientRect();
    return { left, right, top, bottom };
  });
}
