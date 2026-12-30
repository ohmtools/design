import type { Locator, Page } from "@playwright/test";
import { button, expect, restingBox, test } from "./demo";

test.use({ scene: "controls" });

const checkbox = (page: Page, name: string) =>
  page.getByRole("checkbox", { name });

test("a day typed over another is the one typed, though the app skips empty ones", async ({
  demo,
}) => {
  test.fail(true, "React writes the old day back between two keys");
  const day = demo.getByLabel("Day");
  await day.fill("2027-02-03");
  await expect(day).toHaveValue("2027-02-03");
  await day.focus();
  await demo.keyboard.type("01052027");
  await expect(day).toHaveValue("2027-01-05", { timeout: 1000 });
});

test("a checkbox shows what its form sends, after a reset, too", async ({
  demo,
}) => {
  test.fail(true, "Base UI does not listen to reset");
  const news = checkbox(demo, "News");
  const send = button(demo, "Send");
  await news.click();
  await expect(news).not.toBeChecked();
  await send.click();
  await expect(demo.getByText("Sent: off")).toBeVisible();
  await button(demo, "Reset").click();
  await send.click();
  await expect(demo.getByText("Sent: on")).toBeVisible();
  await expect(news).toBeChecked({ timeout: 1000 });
});

test("a checkbox in a locked group is locked, too", async ({ demo }) => {
  test.fail(true, "Base UI's span does not inherit disabled");
  const locked = checkbox(demo, "Locked by its group");
  await locked.click({ force: true });
  await expect(locked).not.toBeChecked({ timeout: 1000 });
  await expect(locked).toBeDisabled({ timeout: 1000 });
});

test("in forced colours the focus has an outline, what is pressed or picked looks different and a popup has a border", async ({
  demo,
}) => {
  test.fail(true, "no rule for forced colours");
  const tab = (name: string) => demo.getByRole("tab", { name });
  const pixel = async (one: Locator) => {
    const { x, y, height } = (await one.boundingBox())!;
    const clip = { x: x + 5, y: y + height / 2, width: 1, height: 1 };
    return (await demo.screenshot({ clip })).toString("base64");
  };
  await demo.emulateMedia({ forcedColors: "active" });
  for (const [on, off] of [
    [button(demo, "Bold"), button(demo, "Italic")],
    [tab("Deutsch"), tab("English")],
  ] as const)
    expect.soft(await pixel(on), String(on)).not.toBe(await pixel(off));
  await demo.keyboard.press("Tab");
  await expect
    .soft(demo.locator(":focus"))
    .toHaveCSS("outline-style", "solid", { timeout: 500 });
  await button(demo, "Far down").click();
  const popup = demo.getByRole("dialog", { name: "Far down" });
  await restingBox(popup);
  await expect
    .soft(popup)
    .toHaveCSS("border-top-width", "1px", { timeout: 500 });
});

for (const size of ["16px", "32px"])
  test(`on a phone long words stay in the drawer and on their button (text at ${size})`, async ({
    demo,
    step,
  }) => {
    test.skip(step !== "narrow", "drawers are for phones");
    test.fail(size === "32px", "neither words nor buttons break");
    await demo.emulateMedia({ reducedMotion: "reduce" });
    await demo.setViewportSize({ width: 360, height: 780 });
    await demo.addStyleTag({ content: `html { font-size: ${size} }` });
    const tooWide = () =>
      demo
        .locator("[data-base-ui-portal] *")
        .evaluateAll((all) =>
          all
            .filter(
              (one) =>
                one.scrollWidth > one.clientWidth + 1 && one.clientWidth > 1,
            )
            .map((one) => `${one.tagName} ${one.textContent}`),
        );
    for (const name of ["Long dialog", "Long question"]) {
      await button(demo, name).click();
      const popup = demo.locator("[data-base-ui-portal] [role*=dialog]");
      await restingBox(popup);
      expect.soft(await tooWide(), name).toEqual([]);
      await demo.keyboard.press("Escape");
      await expect(popup).toHaveCount(0);
    }
  });

test("a pressed button of every variant can be read and looks different from before, on glass, too", async ({
  demo,
  step,
}) => {
  test.skip(step !== "wide", "colours are the same on every screen");
  await demo.addStyleTag({ content: "* { transition: none !important }" });
  await button(demo, "Far down").click();
  await restingBox(demo.getByRole("dialog", { name: "Far down" }));
  for (const colorScheme of ["light", "dark"] as const) {
    await demo.emulateMedia({ colorScheme });
    for (const one of await demo.locator("[aria-label=Variants] > *").all()) {
      const look = (pressed: boolean) => one.evaluate(pressedLook, pressed);
      const at = `${await one.textContent()}, ${colorScheme}`;
      const before = await look(false);
      const after = await look(true);
      const change = after.ground.map((part, i) => part - before.ground[i]!);
      expect.soft(Math.max(...change.map(Math.abs)), at).toBeGreaterThan(10);
      expect.soft(after.contrast, at).toBeGreaterThanOrEqual(4.5);
    }
  }
});

/** What one sees of a button, with everything see-through laid over what is behind it */
function pressedLook(button: Element, pressed: boolean) {
  button.ariaPressed = String(pressed);
  const pixel = new OffscreenCanvas(1, 1).getContext("2d", {
    willReadFrequently: true,
  })!;
  const lay = (colour: string) => {
    pixel.fillStyle = colour;
    pixel.fillRect(0, 0, 1, 1);
    return [...pixel.getImageData(0, 0, 1, 1).data].slice(0, 3);
  };
  const light = (colour: number[]) => {
    const [r, g, b] = colour.map((part) => {
      const value = part / 255;
      return value <= 0.04045
        ? value / 12.92
        : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! + 0.05;
  };
  const layers: Element[] = [];
  for (let one: Element | null = button; one; one = one.parentElement)
    layers.unshift(one);
  let ground = lay("white");
  for (const layer of layers)
    ground = lay(getComputedStyle(layer).backgroundColor);
  const text = lay(getComputedStyle(button).color);
  const [dark, bright] = [light(ground), light(text)].sort((a, b) => a - b);
  return { ground, contrast: bright! / dark! };
}

test("a pressed entry of a group without gaps has no sharp corners", async ({
  demo,
}) => {
  for (const name of ["Mon", "Tue", "Wed"]) {
    const corners = await button(demo, name).evaluate((entry) => {
      const look = getComputedStyle(entry);
      return [
        look.borderTopLeftRadius,
        look.borderTopRightRadius,
        look.borderBottomLeftRadius,
        look.borderBottomRightRadius,
      ];
    });
    expect.soft(corners, name).not.toContain("0px");
  }
});

test("the calendar goes to the month of a day the app sets, a click on a neighbour's day turns nothing", async ({
  demo,
}) => {
  const month = demo.getByRole("grid");
  await demo.getByRole("button", { name: "January 1st, 2027" }).click();
  await expect(demo.getByRole("gridcell", { selected: true })).toHaveText("1");
  await expect(month).toHaveAccessibleName("December 2026");
  await button(demo, "Exam").click();
  await expect(month).toHaveAccessibleName("February 2027", { timeout: 1000 });
  await button(demo, "Go to the Next Month").click();
  await expect(month).toHaveAccessibleName("March 2027");
});
