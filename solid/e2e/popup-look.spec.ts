import type { Locator, Page } from "@playwright/test";
import { button, expect, restingBox, test } from "./test";
import { entry, expectInWindow, popup, select } from "./popup-help";

// Waiting for movement would take half of the time.
test.use({ contextOptions: { reducedMotion: "reduce" } });

const LONG_ENTRY =
  "Electromagnetic fields and waves in matter, with exercises, a laboratory and an excursion";

const LONG_WORD =
  "Electromagneticfieldsandwavesinmatterwithexercisesalaboratoryandanexcursion";

test("the main button is on top, full width and high enough for a finger on phones, else on the right", async ({
  open,
  step,
}) => {
  const page = await open("popup-dialogs");
  for (const [opener, name, mainName, otherName] of [
    ["Edit item", "Edit item", "Save", "Cancel"],
    ["Long question", "Delete all of it?", "Delete", "Keep"],
  ] as const) {
    await button(page, opener).click();
    const box = await restingBox(popup(page, name));
    const main = (await button(popup(page, name), mainName).boundingBox())!;
    const other = (await button(popup(page, name), otherName).boundingBox())!;
    if (step === "narrow") {
      expect(main.y + main.height).toBeLessThan(other.y);
      for (const { width, height } of [main, other]) {
        expect(width).toBeGreaterThan(box.width - 40);
        expect(height).toBeGreaterThanOrEqual(44);
      }
    } else {
      expect(main.y).toBeCloseTo(other.y, 0);
      expect(main.x).toBeGreaterThan(other.x + other.width);
      expect(box.x + box.width - main.x - main.width).toBeLessThan(32);
    }
    await page.keyboard.press("Escape");
    await expect(popup(page, name)).toBeHidden();
  }
});

test("a dialog's close button stays in its corner while the dialog scrolls, clear of the title", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "a drawer has none");
  const page = await open("popup-dialogs");
  await button(page, "Long dialog").click();
  const title = page.getByText(/^A long title/);
  const box = await restingBox(popup(page, (await title.textContent())!));
  const close = button(page, "Close");
  const before = (await close.boundingBox())!;
  expect(before.y - box.y).toBeLessThan(24);
  expect(box.x + box.width - before.x - before.width).toBeLessThan(24);
  const textEnd = await title.evaluate((one) => {
    const range = document.createRange();
    range.selectNodeContents(one);
    return range.getBoundingClientRect().right;
  });
  expect(textEnd).toBeLessThanOrEqual(before.x);
  await page.getByText("Line 40", { exact: true }).scrollIntoViewIfNeeded();
  await expect(title).not.toBeInViewport();
  const after = (await close.boundingBox())!;
  expect([after.x, after.y].map(Math.round)).toEqual(
    [before.x, before.y].map(Math.round),
  );
  await close.click();
  await expect(page.getByText("1 cancelled")).toBeVisible();
});

test("what scrolls under a dialog's close button is blurred there, at its beginning the button has no ground", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "a drawer has none");
  const page = await open("popup-dialogs");
  const blurs = () =>
    button(page, "Close").evaluate((one) => {
      const popup = one.closest("[data-popup]")!;
      let ground: Element = one;
      while (ground !== popup) {
        const { backdropFilter, backgroundColor } = getComputedStyle(ground);
        if (backdropFilter.includes("blur")) return backgroundColor;
        ground = ground.parentElement!;
      }
      return "none";
    });
  const scroller = page.locator("[data-popup-scroller]");
  for (const _ of ["opened", "opened again"]) {
    await button(page, "Long dialog").click();
    await expect(page.getByText(/^A long title/)).toBeVisible();
    expect(await blurs()).toBe("none");
    await scroller.evaluate((one) => (one.scrollTop = 200));
    await expect.poll(blurs).not.toBe("none");
    await page.keyboard.press("Escape");
    await expect(page.getByText(/^A long title/)).toBeHidden();
  }
});

test("on a phone on its side popups keep clear of the camera and the corners, at both sides or one, and lose no height", async ({
  open,
  step,
  browserName,
}) => {
  test.skip(
    step !== "wide" || browserName !== "chromium",
    "only Chromium can pretend to have safe areas",
  );
  const page = await open("popup-dialogs");
  const cdp = await page.context().newCDPSession(page);
  const [width, height] = [600, 390];
  await page.setViewportSize({ width, height });
  for (const [left, right] of [
    [60, 60],
    [60, 0],
    [0, 60],
  ] as const) {
    await cdp.send("Emulation.setSafeAreaInsetsOverride", {
      insets: { left, right, top: 0, bottom: 20 },
    });
    for (const [opener, name] of [
      ["Edit item", "Edit item"],
      ["Read", "Lines"],
      ["Find", "Find"],
    ] as const) {
      await button(page, opener).click();
      const box = await restingBox(popup(page, name));
      const at = `${name} between ${left} and ${right}`;
      expect.soft(box.x, at).toBeGreaterThanOrEqual(left);
      expect.soft(box.x + box.width, at).toBeLessThanOrEqual(width - right);
      if (name === "Lines")
        expect
          .soft(Math.min(box.y, height - box.y - box.height), at)
          .toBeLessThan(12);
      await page.keyboard.press("Escape");
      await expect(popup(page, name)).toBeHidden();
    }
  }
});

test("long entries wrap in a drawer, on the left and high enough for a finger, the field shortens them", async ({
  open,
  step,
}) => {
  test.skip(step !== "narrow", "elsewhere the list is as wide as they are");
  const page = await open("popup-lists");
  const opener = select(page, "Subject");
  const before = await restingBox(opener);
  for (const name of [LONG_ENTRY, LONG_WORD]) {
    await opener.click();
    const list = popup(page, "Subject");
    await restingBox(list);
    const starts = await Promise.all(
      ["Maths", name].map((one) => textStart(list, one)),
    );
    expect(starts[0]).toBeCloseTo(starts[1]!, 0);
    expect(
      (await entry(list, "Maths").boundingBox())!.height,
    ).toBeGreaterThanOrEqual(44);
    await expectInWindow(page, (await entry(list, name).boundingBox())!);
    expect(
      await entry(list, name).evaluate(
        (one) => one.scrollWidth <= one.clientWidth,
      ),
    ).toBe(true);
    await entry(list, name).click();
    await expect(list).toBeHidden();
    expect(await restingBox(opener)).toEqual(before);
    const text = opener.getByText(name, { exact: true });
    expect(
      await text.evaluate((one) => getComputedStyle(one).textOverflow),
    ).toBe("ellipsis");
  }
});

const textStart = (list: Locator, text: string) =>
  list
    .getByText(text, { exact: true })
    .last()
    .evaluate((one) => {
      const range = document.createRange();
      range.selectNodeContents(one.lastChild!);
      return range.getBoundingClientRect().left;
    });

test("a menu hangs at its button, as wide as its longest row and never out of the window", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "phones have a drawer");
  const page = await open("popup-lists");
  for (const [opener, name, edge] of [
    ["Actions", "File actions", "left"],
    ["More", "Entry", "right"],
  ] as const) {
    const at = await restingBox(button(page, opener));
    await button(page, opener).click();
    const menu = popup(page, name);
    const box = await restingBox(menu);
    await expectInWindow(page, box);
    expect(box.y - at.y - at.height).toBeGreaterThanOrEqual(0);
    expect(box.y - at.y - at.height).toBeLessThan(10);
    if (edge === "left") expect(box.x).toBeCloseTo(at.x, 0);
    else expect(box.x + box.width).toBeCloseTo(at.x + at.width, 0);
    await page.keyboard.press("Escape");
  }
  await button(page, "More").click();
  const [long, short] = [
    entry(page, "Move to another timetable"),
    entry(page, "Copy"),
  ];
  expect((await restingBox(long)).height).toBe(
    (await restingBox(short)).height,
  );
});

test("every popup is frosted glass", async ({ open }) => {
  const frosted = (popup: Locator) =>
    popup.evaluate((one: Element | null) => {
      for (; one; one = one.parentElement) {
        const { backdropFilter, backgroundColor } = getComputedStyle(one);
        const alpha = Number(
          /[/,] (0?\.\d+)\)$/.exec(backgroundColor)?.[1] ?? 1,
        );
        if (/blur/.test(backdropFilter)) return alpha > 0.5 && alpha < 0.95;
      }
      return false;
    });
  const lists = await open("popup-lists");
  await button(lists, "Actions").click();
  expect(await frosted(popup(lists, "File actions"))).toBe(true);
  await lists.keyboard.press("Escape");
  await select(lists, "Day").click();
  expect(await frosted(popup(lists, "Day"))).toBe(true);
  const page = await open("popup-dialogs");
  for (const [opener, name] of [
    ["Read", "Lines"],
    ["Edit item", "Edit item"],
    ["Long question", "Delete all of it?"],
  ] as const) {
    await button(page, opener).click();
    expect(await frosted(popup(page, name))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(popup(page, name)).toBeHidden();
  }
});

/** 255 is white, the ground in light mode */
async function groundBeside(page: Page) {
  const clip = {
    x: page.viewportSize()!.width - 4,
    y: 70,
    width: 1,
    height: 1,
  };
  const shot = (await page.screenshot({ clip })).toString("base64");
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const context = document.createElement("canvas").getContext("2d")!;
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, 1, 1).data[0]!;
  }, shot);
}

test("dialogs, questions and drawers darken what lies under them, popups at a button do not", async ({
  open,
  page,
  step,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await open("popup-dialogs");
  for (const [opener, name, dims] of [
    ["Edit item", "Edit item", true],
    ["Long question", "Delete all of it?", true],
    ["Read", "Lines", step === "narrow"],
  ] as const) {
    await button(page, opener).click();
    await restingBox(popup(page, name));
    if (dims) await expect.poll(() => groundBeside(page)).toBeLessThan(180);
    else expect(await groundBeside(page)).toBe(255);
    await page.keyboard.press("Escape");
    await expect.poll(() => groundBeside(page)).toBe(255);
  }
});

/** The longest movement but a control's own, in ms, and how far from its place a popup started */
async function watchMotion(page: Page) {
  await page.evaluate(() => {
    const seen = { longest: 0, tops: [] as number[] };
    const look = () => {
      for (const { effect } of document.getAnimations()) {
        if ((effect as KeyframeEffect).target?.matches("button, input"))
          continue;
        seen.longest = Math.max(
          seen.longest,
          Number(effect!.getComputedTiming().duration),
        );
      }
      const popup = document.querySelector("[role=dialog]");
      if (popup) seen.tops.push(popup.getBoundingClientRect().top);
      requestAnimationFrame(look);
    };
    look();
    Object.assign(window, { seen });
  });
  return () =>
    page.evaluate(() => {
      const { seen } = window as unknown as {
        seen: { longest: number; tops: number[] };
      };
      const { longest, tops } = seen;
      Object.assign(seen, { longest: 0, tops: [] });
      return { longest, from: Math.max(...tops) - Math.min(...tops) };
    });
}

test("popups come and go with a movement, a drawer from below", async ({
  open,
  page,
  step,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open("popup-dialogs");
  const seen = await watchMotion(page);
  await button(page, "Edit item").click();
  await restingBox(popup(page, "Edit item"));
  const coming = await seen();
  expect(coming.longest).toBeGreaterThanOrEqual(step === "narrow" ? 400 : 150);
  if (step === "narrow") expect(coming.from).toBeGreaterThan(100);
  await page.keyboard.press("Escape");
  await expect(popup(page, "Edit item")).toBeHidden();
  expect((await seen()).longest).toBeGreaterThanOrEqual(150);

  await open("popup-lists");
  const seenOfList = await watchMotion(page);
  await select(page, "Day").click();
  await restingBox(popup(page, "Day"));
  expect((await seenOfList()).longest).toBeGreaterThanOrEqual(150);
  await page.keyboard.press("Escape");
  await expect(popup(page, "Day")).toBeHidden();
  expect((await seenOfList()).longest).toBeGreaterThanOrEqual(150);
});

test("with reduced motion nothing moves, popups are there and gone at once", async ({
  open,
  page,
}) => {
  await open("popup-dialogs");
  const seen = await watchMotion(page);
  for (const [opener, name] of [
    ["Edit item", "Edit item"],
    ["Read", "Lines"],
  ] as const) {
    await button(page, opener).click();
    await expect(popup(page, name)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(popup(page, name)).toBeHidden();
  }
  expect((await seen()).longest).toBeLessThanOrEqual(1);
});

test("text in a popup is 14px, its title 16px", async ({ open }) => {
  const page = await open("popup-dialogs");
  const size = (text: string) =>
    page
      .getByText(text, { exact: true })
      .evaluate((one) => getComputedStyle(one).fontSize);
  await button(page, "Long question").click();
  expect(await size("Delete all of it?")).toBe("16px");
  expect(await size("Line 1")).toBe("14px");
});

test("in forced colours a popup has a border, and only the entry with the focus an outline", async ({
  open,
}) => {
  const page = await open("popup-lists");
  await page.emulateMedia({ forcedColors: "active" });
  await page.getByRole("button", { name: "Actions" }).click();
  const entries = page.getByRole("menuitem");
  await entries.nth(1).waitFor();
  await page.keyboard.press("ArrowDown");
  const styled = await entries.evaluateAll((all) =>
    all.map((one) => ({
      isFocused: one === document.activeElement,
      isOutlined: getComputedStyle(one).outlineStyle !== "none",
    })),
  );
  expect(styled.some(({ isFocused }) => isFocused)).toBe(true);
  for (const { isFocused, isOutlined } of styled)
    expect(isOutlined).toBe(isFocused);
  await expect(page.locator("[data-popup]:popover-open").first()).toHaveCSS(
    "border-top-width",
    "1px",
  );
});

test("in forced colours a line, a drawer's handle and a tooltip's edge are still drawn", async ({
  open,
  step,
}) => {
  await open("popup-lists").then((page) =>
    page.emulateMedia({ forcedColors: "active" }),
  );
  const page = await open("popup-lists");
  await button(page, "Actions").click();
  await restingBox(popup(page, "File actions"));
  /** Does it look different from what is just above it? */
  const isSeen = async (one: Locator) => {
    const { x, y, width } = (await one.boundingBox())!;
    const [here, above] = await Promise.all(
      [y, y - 3].map((y) =>
        page.screenshot({
          clip: {
            x: Math.round(x + width / 2),
            y: Math.round(y),
            width: 1,
            height: 1,
          },
        }),
      ),
    );
    return !here!.equals(above!);
  };
  expect(await isSeen(page.getByRole("separator"))).toBe(true);
  if (step === "narrow") {
    const handle = page.locator("[data-popup]:popover-open > :first-child > *");
    expect(await isSeen(handle)).toBe(true);
  }
  if (step !== "wide") return;
  await open("shell");
  await button(page, "Search").hover();
  await expect(page.getByRole("tooltip").first()).toBeVisible();
  expect(
    await page
      .getByRole("tooltip")
      .first()
      .evaluate((one) => getComputedStyle(one).borderTopWidth),
  ).toBe("1px");
});

test("a drawer keeps its height when the page is made larger with two fingers", async ({
  open,
  step,
  browserName,
}) => {
  test.skip(
    step !== "narrow" || browserName !== "chromium",
    "needs a phone and real touches",
  );
  const page = await open("popup-dialogs");
  await button(page, "Edit item").tap();
  const dialog = popup(page, "Edit item");
  await restingBox(dialog);
  const height = () =>
    dialog.evaluate((one) => (one as HTMLElement).offsetHeight);
  const before = await height();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.synthesizePinchGesture", {
    x: 195,
    y: 600,
    scaleFactor: 3,
    relativeSpeed: 800,
  });
  await expect
    .poll(() => page.evaluate(() => window.visualViewport!.scale))
    .toBeGreaterThan(2.5);
  await restingBox(dialog);
  expect(await height()).toBe(before);
});

test("a dialog stands in what Safari shows of the window after it has moved up for the on-screen keyboard", async ({
  open,
  step,
}) => {
  test.skip(step !== "narrow", "only a phone or tablet has that keyboard");
  const page = await open("popup-dialogs");
  await page.setViewportSize({ width: 834, height: 1194 });
  await button(page, "Long dialog").click();
  const dialog = page.getByRole("dialog");
  await restingBox(dialog);
  await dialog.getByRole("textbox").first().focus();
  const seen = { top: 420, height: 774 };
  await page.evaluate(({ top, height }) => {
    const viewport = window.visualViewport!;
    Object.defineProperty(viewport, "offsetTop", { get: () => top });
    Object.defineProperty(viewport, "height", { get: () => height });
    viewport.dispatchEvent(new Event("resize"));
  }, seen);
  await expect
    .poll(async () => (await dialog.boundingBox())!.height)
    .toBeLessThan(seen.height);
  const box = await restingBox(dialog);
  expect(box.y + box.height).toBeLessThanOrEqual(seen.top + seen.height);
  expect(box.y).toBeGreaterThanOrEqual(seen.top);
});
