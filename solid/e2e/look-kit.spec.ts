import type { Locator, Page } from "@playwright/test";
import { button, expect, field, restingBox, test, type Open } from "./test";

test.use({ contextOptions: { reducedMotion: "reduce" } });

/** The kit without transitions: a colour is there as soon as the pointer or the focus is */
async function openKit(open: Open) {
  const page = await open("look-kit");
  await page.addStyleTag({
    content: "*, ::before, ::after { transition: none !important }",
  });
  return page;
}

const GROUNDS = ["On the page", "On the glass"];
const ground = (page: Page, name: string) => page.getByRole("region", { name });
const checkbox = (within: Locator, name: string) =>
  within.getByRole("checkbox", { name });

test("the keyboard's focus is seen on every control, on the page and on the glass", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "the same on every step");
  const page = await openKit(open);
  await page.keyboard.press("Tab");
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    const { unseen, count } = await page.evaluate(() => {
      const look = (one: Element) =>
        [one, one.parentElement!, ...one.children].map((part) => {
          const { borderColor, boxShadow, outline, outlineStyle } =
            getComputedStyle(part);
          return [
            borderColor,
            boxShadow,
            outlineStyle === "none" || outline,
          ].join();
        });
      // A red field shows its caret, WebKit marks the part of a date or time that is typed in.
      const marksItself = "[aria-invalid=true], [type=date], [type=time]";
      const others = `:disabled, [type=hidden], [aria-hidden=true], [role=grid] *, ${marksItself}`;
      const controls = [
        ...document.querySelectorAll<HTMLElement>(
          "button, input, textarea, [tabindex]",
        ),
      ].filter((one) => one.tabIndex >= 0 && !one.matches(others));
      const unseen = controls.filter((one) => {
        (document.activeElement as HTMLElement).blur();
        const before = look(one).join();
        one.focus({ preventScroll: true });
        return look(one).join() === before;
      });
      return {
        unseen: unseen.map(
          (one) =>
            one.getAttribute("aria-label") ?? (one.textContent || one.id),
        ),
        count: controls.length,
      };
    });
    expect(count).toBeGreaterThan(30);
    expect.soft(unseen, colorScheme).toEqual([]);
  }
});

test("what is disabled is dimmed with its own label alone, and does nothing", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "the same on every step");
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
  step,
}) => {
  test.skip(step !== "wide", "a finger does not hover");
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
  step,
}) => {
  test.skip(step !== "wide", "the same on every step");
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
  step,
}) => {
  test.skip(step !== "wide", "a finger does not hover");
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

/** What one sees at its left edge, beside its text or icon */
async function pixelOf(page: Page, one: Locator) {
  await one.scrollIntoViewIfNeeded();
  const { x, y, height } = (await one.boundingBox())!;
  const clip = { x: x + 5, y: y + height / 2, width: 1, height: 1 };
  return (await page.screenshot({ clip })).toString("base64");
}

test("in forced colours, too, what is picked, pressed or open looks different", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "the same on every step");
  const page = await openKit(open);
  await page.emulateMedia({ forcedColors: "active" });
  const kit = ground(page, "On the glass");
  const tab = (name: string) => kit.getByRole("tab", { name });
  const day = (name: string) => kit.getByRole("gridcell", { name });
  for (const [on, off] of [
    [button(kit, "Lecture"), button(kit, "Exercise")],
    [button(kit, "Notes"), button(kit, "Edit")],
    [tab("Linear"), tab("Logarithmic")],
    [day("December 10"), day("December 17")],
  ] as const)
    expect
      .soft(await pixelOf(page, on), String(on))
      .not.toBe(await pixelOf(page, off));

  await open("panels-area");
  await button(page, "Settings").click();
  const section = (name: string) =>
    page.getByRole("navigation").getByRole("button", { name });
  await restingBox(section("General"));
  expect(await pixelOf(page, section("General"))).not.toBe(
    await pixelOf(page, section("Constants")),
  );
});

test("in forced colours the focus has an outline, the settings' dialog a border and a slider its track", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "the same on every step");
  const page = await openKit(open);
  await page.emulateMedia({ forcedColors: "active" });
  const kit = ground(page, "On the glass");
  const focused = page.locator(":focus");
  await field(kit, "Remark").focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(focused).toHaveCSS("outline-width", "2px");
  await expect(focused).toHaveCSS("outline-style", "solid");
  await kit.getByRole("gridcell", { name: "December 10" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(focused).toHaveText("11");
  await expect(focused).toHaveCSS("outline-style", "solid");

  const track = kit.locator("[data-slot=slider-track]");
  await expect(track).toHaveCSS("outline-style", "solid");

  await open("panels-area");
  await button(page, "Settings").click();
  await expect(page.getByRole("dialog", { name: "Settings" })).toHaveCSS(
    "border-top-width",
    "1px",
  );
});

test("a field with a mistake is red and says what is wrong with it", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "the same on every step");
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

test("fields are as wide as their column, and 16px on phones, or iOS zooms in on them", async ({
  open,
  step,
}) => {
  test.skip(step !== "narrow", "only phones do that");
  const page = await openKit(open);
  const kit = ground(page, "On the page");
  const [day, start] = [kit.getByLabel("Day"), kit.getByLabel("Start")];
  for (const size of [
    { width: 390, height: 844 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(size);
    const whole = (await field(kit, "Name").boundingBox())!;
    const [left, right] = [
      (await day.boundingBox())!,
      (await start.boundingBox())!,
    ];
    expect(left.x).toBeCloseTo(whole.x, 0);
    expect(left.x + left.width).toBeLessThan(right.x);
    expect(right.x + right.width).toBeCloseTo(whole.x + whole.width, 0);
    for (const one of [field(kit, "Name"), field(kit, "Remark"), day, start])
      await expect(one).toHaveCSS("font-size", "16px");
  }
});

test("a finger that misses a checkbox by a few pixels still hits it", async ({
  open,
  step,
}) => {
  test.skip(step !== "narrow", "needs a finger");
  const page = await openKit(open);
  const box = checkbox(ground(page, "On the page"), "Only on demand");
  await box.scrollIntoViewIfNeeded();
  const { x, y, height } = (await box.boundingBox())!;
  await page.touchscreen.tap(x - 8, y + height / 2);
  await expect(box).toBeChecked();
  await page.touchscreen.tap(x + 4, y - 5);
  await expect(box).not.toBeChecked();
});

test("a slider's thumb stays within the width of its track and says what its place means", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "the same on every step");
  const page = await openKit(open);
  const kit = ground(page, "On the page");
  const slider = kit.getByRole("slider", { name: "Time" });
  const column = (await field(kit, "Name").boundingBox())!;
  await expect(slider).toHaveAttribute("aria-valuetext", "t = 0.3 T");
  await slider.focus();
  await page.keyboard.press("Home");
  await expect(slider).toHaveAttribute("aria-valuetext", "t = 0 T");
  expect((await slider.boundingBox())!.x).toBeGreaterThanOrEqual(column.x - 1);
  await page.keyboard.press("End");
  await expect(slider).toHaveAttribute("aria-valuetext", "t = 1 T");
  const { x, width } = (await slider.boundingBox())!;
  expect(x + width).toBeLessThanOrEqual(column.x + column.width + 1);
  expect(x + width).toBeGreaterThan(column.x + column.width - 8);
});

test("the calendar begins its weeks on Monday with their number, in the app's language", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "the same on every step");
  const page = await openKit(open);
  const days = async () =>
    (await page.getByRole("grid").innerText()).split(/\s+/).join(" ");
  expect(await days()).toMatch(
    /Mon? Tue? Wed? Thu? Fri? Sat? Sun? 49 (30 )?1 2 3 4 5 6 50 7 8 9/,
  );
  await expect(page.getByText("December 2026").first()).toBeVisible();
  await page.getByRole("tab", { name: "Deutsch" }).click();
  await expect(page.getByText("Dezember 2026").first()).toBeVisible();
  expect(await days()).toMatch(/Mo Di Mi Do Fr Sa So 49/);
});

test("the picked day stands out, also under the pointer, on a calendar without a ground of its own", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "the same on every step");
  const page = await openKit(open);
  const glass = ground(page, "On the glass");
  const grid = page.getByRole("grid");
  const picked = grid.getByRole("gridcell", { selected: true });
  const day = (text: string) => grid.getByText(text, { exact: true });
  await expect(picked).toHaveText("10");
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await day("17").hover();
    const hovered = await colours(day("17"));
    await day("10").hover();
    const { ground: own, text } = await colours(day("10"));
    expect.soft(contrast(own, hovered.ground), colorScheme).toBeGreaterThan(3);
    expect.soft(contrast(text, own), colorScheme).toBeGreaterThanOrEqual(4.5);
    const around = await colours(grid.getByText(/^Mon?$/));
    expect(around.ground).toEqual(
      (await colours(glass.getByRole("heading"))).ground,
    );
  }
  await day("17").click();
  await expect(picked).toHaveText("17");

  const frame = (text: string) =>
    day(text).evaluate((one) => {
      const button = one.closest("button, [role=gridcell]")!;
      return (
        getComputedStyle(button).boxShadow +
        getComputedStyle(button).outlineStyle
      );
    });
  const unfocused = await frame("18");
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(() => frame("18"), "the day with the focus is marked")
    .not.toBe(unfocused);
});

type Colour = [red: number, green: number, blue: number];

/** The colours one sees, with everything see-through laid over what is behind it */
const colours = (one: Locator) =>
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

function contrast(a: Colour, b: Colour) {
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

const difference = (a: Colour, b: Colour) =>
  Math.max(...a.map((part, i) => Math.abs(part - b[i]!)));
