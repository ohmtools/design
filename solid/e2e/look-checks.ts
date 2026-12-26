import { AxeBuilder } from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";
import { button, expect, field } from "./test";

type Size = { width: number; height: number };
/** The sizes every visible change is looked at on */
export const SIZES: [Size, ...Size[]] = [
  { width: 360, height: 740 },
  { width: 400, height: 860 },
  { width: 844, height: 390 },
  { width: 834, height: 1194 },
  { width: 1440, height: 900 },
];

type State = {
  shown: (page: Page) => Locator;
  open: (page: Page) => Promise<void>;
};
const opens = (name: string, shown: State["shown"]): State => ({
  shown,
  open: (page) => button(page, name).click(),
});
const inPopup = (text: string) => (page: Page) =>
  page.getByText(text, { exact: true });

/** What can be open over the main demo's content; each closes with `leave` */
export const OPEN = {
  menu: opens("Actions", inPopup("Delete all")),
  select: {
    shown: inPopup("Large"),
    open: (page) => page.getByText("Medium").first().click(),
  },
  popover: opens("Details", inPopup("Room 101")),
  dialog: opens("New item", (page) => button(page, "Create")),
  question: {
    shown: inPopup("Delete all items?"),
    open: async (page) => {
      await button(page, "Actions").click();
      await page.getByText("Delete all").click();
    },
  },
  panel: opens("Notes", (page) => field(page, "Note")),
  settings: opens("Settings", (page) =>
    page.getByRole("heading", { name: "Settings" }),
  ),
} satisfies Record<string, State>;

export async function enter(page: Page, { open, shown }: State) {
  await open(page);
  await expect(shown(page)).toBeVisible();
  await settled(page);
}

export async function leave(page: Page, { shown }: State) {
  // A sidebar stays when Esc is pressed: its button closes it.
  const isSidebar =
    page.viewportSize()!.width >= 1024 &&
    (await field(page, "Note").isVisible());
  if (isSidebar) await button(page, "Notes").click();
  else await page.keyboard.press("Escape");
  await expect(shown(page)).toBeHidden();
  await settled(page);
}

/** Brings the toast that takes it back */
export async function deleteAnItem(page: Page) {
  await button(page, "Actions").click();
  await page.getByText("Delete an item").click();
  await expect(button(page, "Undo")).toBeVisible();
}

/** Resolves once nothing moves any more */
export const settled = (page: Page) =>
  page.evaluate(async () => {
    const frame = () => new Promise(requestAnimationFrame);
    await frame();
    do await frame();
    while (document.getAnimations().some((one) => one.playState === "running"));
  });

/** Shows the page at another size, at rest */
export async function resize(page: Page, size: Size) {
  await page.setViewportSize(size);
  await settled(page);
}

/**
 * What someone looking at the page would find wrong with where things are, empty when nothing is.
 * `shortened`: texts that may end in an ellipsis. `covered`: something lies over the page.
 */
export const misplaced = (
  page: Page,
  {
    shortened = [],
    covered = false,
  }: { shortened?: string[]; covered?: boolean } = {},
) =>
  page.evaluate(
    ({ shortened, covered }) => {
      const problems = new Set<string>();
      const { documentElement: root } = document;
      if (root.scrollWidth > innerWidth)
        problems.add(`the page is ${root.scrollWidth}px wide`);
      if (root.scrollHeight > innerHeight)
        problems.add(`the page is ${root.scrollHeight}px tall`);
      if (scrollX || scrollY) problems.add("the page has scrolled");

      const shown = (element: Element) => {
        if (
          !element.checkVisibility({
            opacityProperty: true,
            visibilityProperty: true,
          })
        )
          return false;
        for (let one: Element | null = element; one; one = one.parentElement) {
          const { width, height } = one.getBoundingClientRect();
          const forScreenReaders = width <= 1 && height <= 1;
          if (forScreenReaders && getComputedStyle(one).overflow !== "visible")
            return false;
        }
        return true;
      };
      for (const box of document.body.querySelectorAll("*")) {
        const { overflowX, overflowY } = getComputedStyle(box);
        const goesDown =
          /auto|scroll/.test(overflowY) &&
          box.scrollHeight > box.clientHeight + 1;
        const goesAcross =
          /auto|scroll/.test(overflowX) &&
          box.scrollWidth > box.clientWidth + 1;
        if (goesDown && goesAcross && shown(box))
          problems.add("a region scrolls in both directions");
      }
      const escapesClipping = (element: Element) =>
        element.matches(":popover-open, dialog:modal") ||
        getComputedStyle(element).position === "fixed";

      const texts = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
      );
      while (texts.nextNode()) {
        const text = texts.currentNode.nodeValue!.trim();
        const parent = texts.currentNode.parentElement!;
        if (!text || parent.matches("script, style") || !shown(parent))
          continue;
        const range = document.createRange();
        range.selectNodeContents(texts.currentNode);
        // What has to be visible: the text, or the region it can be scrolled into view in.
        const whole = range.getBoundingClientRect();
        if (!whole.width) continue;
        let { left, right, top, bottom } = whole;
        for (
          let box: Element | null = parent;
          box && box !== root;
          box = box.parentElement
        ) {
          const style = getComputedStyle(box);
          const { overflowX, overflowY, textOverflow } = style;
          const edge = box.getBoundingClientRect();
          const framed =
            parseFloat(style.borderLeftWidth) ||
            !style.backgroundColor.endsWith(", 0)");
          if (
            overflowX === "visible" &&
            framed &&
            (left < edge.left - 1 || right > edge.right + 1)
          )
            problems.add(`"${text}" runs out of its box`);
          if (/auto|scroll/.test(overflowX)) ({ left, right } = edge);
          else if (
            overflowX !== "visible" &&
            (left < edge.left - 1 || right > edge.right + 1)
          ) {
            if (textOverflow !== "ellipsis")
              problems.add(`"${text}" is cut off`);
            else if (!shortened.includes(text))
              problems.add(`"${text}" is shortened`);
            ({ left, right } = edge);
          }
          if (/auto|scroll/.test(overflowY)) ({ top, bottom } = edge);
          else if (
            overflowY !== "visible" &&
            (top < edge.top - 1 || bottom > edge.bottom + 1)
          ) {
            problems.add(`"${text}" is cut off above or below`);
            ({ top, bottom } = edge);
          }
          if (escapesClipping(box)) break;
        }
        if (
          left < -1 ||
          right > innerWidth + 1 ||
          top < -1 ||
          bottom > innerHeight + 1
        )
          problems.add(`"${text}" leaves the window`);
      }

      if (covered) return [...problems];
      const scroller = (element: Element) => {
        let box = element.parentElement;
        while (box && !/auto|scroll/.test(getComputedStyle(box).overflowY))
          box = box.parentElement;
        return box;
      };
      const controls = [
        ...document.querySelectorAll(
          "a[href], button, input, textarea, [role=tab], [role=checkbox]",
        ),
      ].filter(shown);
      const places = controls.map((control) => ({
        control,
        name: (
          control.getAttribute("aria-label") ||
          control.textContent ||
          control.id
        ).trim(),
        box: control.getBoundingClientRect(),
        within: scroller(control),
      }));
      for (const [i, a] of places.entries())
        for (const b of places.slice(i + 1)) {
          if (a.within !== b.within || a.control.contains(b.control)) continue;
          const across =
            Math.min(a.box.right, b.box.right) -
            Math.max(a.box.left, b.box.left);
          const down =
            Math.min(a.box.bottom, b.box.bottom) -
            Math.max(a.box.top, b.box.top);
          if (across > 1 && down > 1)
            problems.add(`"${b.name}" lies on "${a.name}"`);
        }
      return [...problems];
    },
    { shortened, covered },
  );

/** What breaks the design's rules of type and shape, empty when nothing does */
export const offStyle = (page: Page) =>
  page.evaluate(() => {
    const problems = new Set<string>();
    const pixel = new OffscreenCanvas(1, 1).getContext("2d", {
      willReadFrequently: true,
    })!;
    const paints = (colour: string) => {
      pixel.clearRect(0, 0, 1, 1);
      pixel.fillStyle = colour;
      pixel.fillRect(0, 0, 1, 1);
      return pixel.getImageData(0, 0, 1, 1).data[3]! > 0;
    };
    for (const element of document.body.querySelectorAll("*")) {
      if (element.matches("script, style")) continue;
      if (
        !element.checkVisibility({
          opacityProperty: true,
          visibilityProperty: true,
        })
      )
        continue;
      const style = getComputedStyle(element);
      const text = (
        element.getAttribute("aria-label") ??
        element.textContent ??
        ""
      ).trim();
      const what = `<${element.localName}> "${text.slice(0, 40)}"`;

      const hasText = [...element.childNodes].some(
        (node) => node.nodeType === 3 && node.nodeValue!.trim(),
      );
      if (hasText || element.matches("input, textarea")) {
        if (!["12px", "14px", "16px"].includes(style.fontSize))
          problems.add(`${what} is set in ${style.fontSize}`);
        if (style.textTransform !== "none")
          problems.add(`${what} is ${style.textTransform}`);
        if (!/^"?Geist/.test(style.fontFamily))
          problems.add(`${what} is set in ${style.fontFamily}`);
      }

      const { left, right, top, bottom, width, height } =
        element.getBoundingClientRect();
      const isLine = width < 4 || height < 4;
      const parent = element.parentElement!;
      const isClipped = getComputedStyle(parent).overflow !== "visible";
      const framed = (["Top", "Right", "Bottom", "Left"] as const).every(
        (side) =>
          parseFloat(style[`border${side}Width`]) &&
          paints(style[`border${side}Color`]),
      );
      if (isLine || isClipped || !(framed || paints(style.backgroundColor)))
        continue;
      const [atLeft, atRight] = [left <= 0, right >= innerWidth];
      const [atTop, atBottom] = [top <= 0, bottom >= innerHeight];
      const sharp = [
        !atLeft && !atTop && style.borderTopLeftRadius,
        !atRight && !atTop && style.borderTopRightRadius,
        !atLeft && !atBottom && style.borderBottomLeftRadius,
        !atRight && !atBottom && style.borderBottomRightRadius,
      ].includes("0px");
      if (sharp) problems.add(`${what} has sharp corners`);
    }
    return [...problems];
  });

/** What axe finds, as "rule: element, message" */
export async function violations(
  page: Page,
  { only, without }: { only?: string; without?: string } = {},
) {
  const menu = page
    .locator("[role=menu], [role=listbox]")
    .filter({ visible: true });
  const axe = new AxeBuilder({ page })
    // In the page itself, not in a second one: that takes half as long.
    .setLegacyMode()
    .options({
      resultTypes: ["violations"],
      rules: {
        "target-size": { enabled: true },
        // Has a test of its own.
        region: { enabled: false },
        // The page's heading lies behind a menu open as a drawer; axe grants that to dialogs alone.
        "page-has-heading-one": { enabled: (await menu.count()) === 0 },
      },
    });
  if (only) axe.include(only);
  if (without) axe.exclude(without);
  const { violations } = await axe.analyze();
  return violations.flatMap(({ id, nodes }) =>
    nodes.map(({ html, any, failureSummary }) =>
      [id, html.slice(0, 160), any[0]?.message ?? failureSummary].join(": "),
    ),
  );
}
