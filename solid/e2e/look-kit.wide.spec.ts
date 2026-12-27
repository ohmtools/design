import type { Locator, Page } from "@playwright/test";
import { button, expect, field, restingBox, test } from "./test";
import { openKit, ground, colours, contrast } from "./look-kit-help";

test.use({ contextOptions: { reducedMotion: "reduce" } });

/** What one sees at its left edge, beside its text or icon */
async function pixelOf(page: Page, one: Locator) {
  await one.scrollIntoViewIfNeeded();
  const { x, y, height } = (await one.boundingBox())!;
  const clip = { x: x + 5, y: y + height / 2, width: 1, height: 1 };
  return (await page.screenshot({ clip })).toString("base64");
}

test("the keyboard's focus is seen on every control, on the page and on the glass", async ({
  open,
}) => {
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

test("in forced colours, too, what is picked, pressed or open looks different", async ({
  open,
}) => {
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
}) => {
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

test("in forced colours today is still marked, and lines are drawn", async ({
  page,
  open,
}) => {
  await page.clock.setFixedTime(new Date(2026, 11, 26, 12));
  await openKit(open);
  await page.emulateMedia({ forcedColors: "active" });
  const day = (text: string) =>
    page.getByRole("grid").getByText(text, { exact: true });
  await expect(day("26")).toHaveCSS("text-decoration-line", "underline");
  await expect(day("25")).toHaveCSS("text-decoration-line", "none");

  const line = page.locator("[data-slot=separator]").first();
  const looks = await line.evaluate((one) =>
    [one, document.body].map((each) => getComputedStyle(each).backgroundColor),
  );
  expect(looks[0]).not.toBe(looks[1]);
});

test("a slider's thumb stays within the width of its track and says what its place means", async ({
  open,
}) => {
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
}) => {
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
}) => {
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

test("what lies on the page is frosted glass in Safari before 18, too, which knows it only by its own name", async ({
  page,
  open,
  browserName,
}) => {
  test.skip(browserName !== "webkit", "only Safari has a name of its own");
  await page.route("**/*.css", async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      /(?<!-webkit-)backdrop-filter:/g,
      "unknown-filter:",
    );
    await route.fulfill({ response, body });
  });
  await openKit(open);
  const glass = ground(page, "On the glass");
  await expect(glass).toHaveCSS("backdrop-filter", /blur/);
});
