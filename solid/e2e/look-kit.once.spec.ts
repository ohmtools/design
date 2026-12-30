import type { Locator, Page } from "@playwright/test";
import { button, expect, field, hasFocus, test } from "./test";
import {
  openKit,
  GROUNDS,
  ground,
  checkbox,
  type Colour,
  colours,
  contrast,
} from "./look-kit-help";

test.use({ contextOptions: { reducedMotion: "reduce" } });

const difference = (a: Colour, b: Colour) =>
  Math.max(...a.map((part, i) => Math.abs(part - b[i]!)));

test("what is disabled is dimmed with its own label alone, and does nothing", async ({
  open,
}) => {
  const page = await openKit(open);
  const kit = ground(page, "On the page");
  const opacity = (one: Locator) =>
    one.evaluate((element) => {
      let all = 1;
      for (let one: Element | null = element; one; one = one.parentElement)
        all *= Number(getComputedStyle(one).opacity);
      return all;
    });
  const dimmed = [
    button(kit, "Locked"),
    field(kit, "Semester"),
    checkbox(kit, "Exam"),
    kit.getByText("Exam", { exact: true }),
  ];
  for (const one of dimmed) expect(await opacity(one)).toBeLessThan(0.7);
  expect(await opacity(kit.getByText("Not yet announced"))).toBe(1);

  await button(kit, "Locked").click({ force: true });
  await kit.getByText("Exam", { exact: true }).click({ force: true });
  await expect(checkbox(kit, "Exam")).not.toBeChecked();
  await button(kit, "Save").click();
  await expect(kit.getByRole("status")).toHaveText("Saved: 1");
});

test("a button's text keeps its contrast under the pointer, on the page and on the glass", async ({
  open,
}) => {
  const page = await openKit(open);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    for (const name of GROUNDS)
      for (const text of [
        "Save",
        "Example",
        "Later",
        "Cancel",
        "Delete",
        "Help",
      ]) {
        const one = button(ground(page, name), text);
        const rest = await colours(one);
        await one.hover();
        const { ground: behind, text: ink } = await colours(one);
        const at = `${text}, ${name}, ${colorScheme}`;
        expect.soft(contrast(ink, behind), at).toBeGreaterThanOrEqual(4.5);
        if (text !== "Help")
          expect.soft(behind, `${at} reacts`).not.toEqual(rest.ground);
        await page.mouse.move(0, 0);
      }
  }
});

test("an empty checkbox is seen on every ground, its outline is all there is of it", async ({
  open,
}) => {
  const page = await openKit(open);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    for (const name of GROUNDS) {
      const { border, behind } = await colours(
        checkbox(ground(page, name), "Only on demand"),
      );
      expect
        .soft(contrast(border, behind), `${name}, ${colorScheme}`)
        .toBeGreaterThanOrEqual(3);
    }
  }
});

test("what is switched on looks different from what the pointer is on", async ({
  open,
}) => {
  const page = await openKit(open);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    for (const name of GROUNDS) {
      const kit = ground(page, name);
      for (const [on, off] of [
        ["Lecture", "Exercise"],
        ["Notes", "Edit"],
      ] as const) {
        const at = `${on}, ${name}, ${colorScheme}`;
        await expect(button(kit, on)).toHaveAttribute("aria-pressed", "true");
        const rest = await colours(button(kit, off));
        await button(kit, off).hover();
        const hovered = await colours(button(kit, off));
        await button(kit, on).hover();
        const pressed = await colours(button(kit, on));
        expect
          .soft(difference(pressed.ground, hovered.ground), at)
          .toBeGreaterThan(3);
        expect
          .soft(difference(pressed.ground, rest.ground), at)
          .toBeGreaterThan(10);
      }
    }
  }
});

test("a button that is pressed keeps its text's contrast and looks different from before", async ({
  open,
}) => {
  const page = await openKit(open);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    for (const name of GROUNDS)
      for (const text of ["Save", "Example", "Later", "Cancel", "Delete"]) {
        const one = button(ground(page, name), text);
        const press = (now: boolean) =>
          one.evaluate((button, now) => (button.ariaPressed = `${now}`), now);
        await press(false);
        const rest = await colours(one);
        await press(true);
        const pressed = await colours(one);
        const at = `${text}, ${name}, ${colorScheme}`;
        expect
          .soft(contrast(pressed.text, pressed.ground), at)
          .toBeGreaterThanOrEqual(4.5);
        expect
          .soft(difference(pressed.ground, rest.ground), at)
          .toBeGreaterThan(10);
      }
  }
});

test("a picked day is marked in the month after its own, too, also in forced colours", async ({
  open,
}) => {
  const page = await openKit(open);
  const day = (name: string) => page.getByRole("gridcell", { name });
  await day("December 31").click();
  await button(ground(page, "On the glass"), "Next month").click();
  await expect(page.getByText("January 2027")).toBeVisible();
  for (const forcedColors of ["none", "active"] as const) {
    await page.emulateMedia({ forcedColors });
    const picked = await colours(day("December 31"));
    const other = await colours(day("December 30"));
    expect(
      difference(picked.ground, other.ground),
      `forced colours: ${forcedColors}`,
    ).toBeGreaterThan(10);
  }
});

test("the button of a file field looks different from the file's name beside it", async ({
  open,
}) => {
  const page = await open("look-long-words");
  const look = await page
    .getByLabel("Stundenplan", { exact: true })
    .evaluate((field) => {
      const style = getComputedStyle(field, "::file-selector-button");
      return [style.backgroundColor, style.borderTopWidth, style.fontWeight];
    });
  const plainText = ["rgba(0, 0, 0, 0)", "0px", "400"];
  expect(look).not.toEqual(plainText);
});

test("a field with a mistake is red and says what is wrong with it", async ({
  open,
}) => {
  const page = await openKit(open);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    for (const name of GROUNDS) {
      const kit = ground(page, name);
      const address = field(kit, "Address");
      await expect(address).toHaveAccessibleDescription(
        "That is not a web address.",
      );
      const isRed = ([r, g, b]: Colour) => r - Math.max(g, b) > 40;
      const at = `${name}, ${colorScheme}`;
      expect.soft(isRed((await colours(address)).border), at).toBe(true);
      const message = kit.getByText("That is not a web address.");
      expect.soft(isRed((await colours(message)).text), at).toBe(true);
      expect
        .soft(isRed((await colours(field(kit, "Name"))).border), at)
        .toBe(false);
    }
  }
});

test("a field that is wrong shows, too, that it has the focus", async ({
  open,
}) => {
  const page = await openKit(open);
  const kit = ground(page, "page");
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    for (const name of ["Name", "Address"]) {
      const one = field(kit, name);
      const look = () =>
        one.evaluate((element) => {
          const { borderColor, boxShadow } = getComputedStyle(element);
          return `${borderColor} ${boxShadow}`;
        });
      await one.blur();
      const before = await look();
      await one.focus();
      await expect.poll(look, `${name}, ${colorScheme}`).not.toBe(before);
    }
  }
});

test("who asks for more contrast sees the edge of what has the focus on every ground", async ({
  open,
}) => {
  const page = await openKit(open);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, contrast: "more" });
    for (const name of GROUNDS) {
      const one = field(ground(page, name), "Name");
      await one.focus();
      const { border, behind } = await colours(one);
      expect
        .soft(contrast(border, behind), `${name}, ${colorScheme}`)
        .toBeGreaterThanOrEqual(3);
    }
  }
});

/** The strongest contrast between what one sees at the same place in two pictures */
const change = (page: Page, before: Buffer, after: Buffer) =>
  page.evaluate(
    async (pictures) => {
      const [one, other] = await Promise.all(
        pictures.map(async (picture) => {
          const image = new Image();
          image.src = `data:image/png;base64,${picture}`;
          await image.decode();
          const { width, height } = image;
          const canvas = new OffscreenCanvas(width, height).getContext("2d")!;
          canvas.drawImage(image, 0, 0);
          const { data } = canvas.getImageData(0, 0, width, height);
          return Array.from({ length: width * height }, (_, i) => {
            const [r, g, b] = [0, 1, 2].map((part) => {
              const value = data[4 * i + part]! / 255;
              return value <= 0.04045
                ? value / 12.92
                : ((value + 0.055) / 1.055) ** 2.4;
            });
            return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! + 0.05;
          });
        }),
      );
      return one!.reduce(
        (most, light, i) =>
          Math.max(most, light / other![i]!, other![i]! / light),
        1,
      );
    },
    [before, after].map((picture) => picture.toString("base64")),
  );

test("who asks for more contrast sees which row of the settings and which entry of a menu has the focus, too", async ({
  open,
  page,
}) => {
  await page.setViewportSize({ width: 834, height: 1194 });
  await page.emulateMedia({ contrast: "more", reducedMotion: "reduce" });
  /** From one that has the focus to the next one, and back */
  const seen = async (one: Locator, next: string, back: string) => {
    await expect(one).toBeFocused();
    const { x, y, width, height } = (await one.boundingBox())!;
    const clip = { x, y: y - 3, width, height: height + 6 };
    await page.keyboard.press(next);
    await expect(one).not.toBeFocused();
    const without = await page.screenshot({ clip });
    await page.keyboard.press(back);
    await expect(one).toBeFocused();
    return change(page, without, await page.screenshot({ clip }));
  };

  await open("panels-area");
  await page.getByRole("button", { name: "Settings" }).first().focus();
  await page.keyboard.press("Enter");
  const list = page.getByRole("navigation", { name: "Settings" });
  const row = list.getByRole("button").first();
  await expect(row).toBeVisible();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  expect
    .soft(await seen(row, "Tab", "Shift+Tab"), "a row of the settings")
    .toBeGreaterThanOrEqual(3);

  await open("popup-lists");
  await page.getByRole("button", { name: "Actions" }).focus();
  await page.keyboard.press("ArrowDown");
  const menu = page.getByRole("menu", { name: "Actions" });
  await expect.poll(() => hasFocus(menu)).toBe(true);
  // Opened before its code is there, the menu has the focus itself (KNOWN_ISSUES.md).
  await page.keyboard.press("Home");
  const entry = page.getByRole("menuitem", { name: "Rename" });
  expect
    .soft(await seen(entry, "ArrowDown", "ArrowUp"), "an entry of a menu")
    .toBeGreaterThanOrEqual(3);
});
