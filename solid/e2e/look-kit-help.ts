import type { Locator, Page } from "@playwright/test";
import type { Open } from "./test";

/** The kit without transitions: a colour is there as soon as the pointer or the focus is */
export async function openKit(open: Open) {
  const page = await open("look-kit");
  await page.addStyleTag({
    content: "*, ::before, ::after { transition: none !important }",
  });
  return page;
}

export const GROUNDS = ["On the page", "On the glass"];
export const ground = (page: Page, name: string) =>
  page.getByRole("region", { name });

export const checkbox = (within: Locator, name: string) =>
  within.getByRole("checkbox", { name });

export type Colour = [red: number, green: number, blue: number];

/** The colours one sees, with everything see-through laid over what is behind it */
export const colours = (one: Locator) =>
  one.evaluate((element) => {
    const pixel = new OffscreenCanvas(1, 1).getContext("2d", {
      willReadFrequently: true,
    })!;
    const lay = (colour: string) => {
      pixel.fillStyle = colour;
      pixel.fillRect(0, 0, 1, 1);
      return Array.from(pixel.getImageData(0, 0, 1, 1).data.slice(0, 3)) as [
        number,
        number,
        number,
      ];
    };
    const layers: Element[] = [];
    for (let one = element.parentElement; one; one = one.parentElement)
      layers.unshift(one);
    const style = getComputedStyle(element);
    let behind = lay("white");
    for (const layer of layers)
      behind = lay(getComputedStyle(layer).backgroundColor);
    const ground = lay(style.backgroundColor);
    const text = lay(style.color);
    lay(`rgb(${ground.join()})`);
    return { behind, ground, text, border: lay(style.borderTopColor) };
  });

export function contrast(a: Colour, b: Colour) {
  const light = (colour: Colour) => {
    const linear = (part: number) => {
      const value = part / 255;
      return value <= 0.04045
        ? value / 12.92
        : ((value + 0.055) / 1.055) ** 2.4;
    };
    const [r, g, b] = colour;
    return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b) + 0.05;
  };
  const [one, other] = [light(a), light(b)];
  return Math.max(one, other) / Math.min(one, other);
}
