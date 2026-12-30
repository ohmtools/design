import { button, expect, field, restingBox, test, toast } from "./test";
import { tab, boxOf, rows, taps } from "./shell-header-help";

const PHONE = { width: 390, height: 844 };
const PHONE_SIDEWAYS = { width: 844, height: 390 };
const SMALL_PHONE_SIDEWAYS = { width: 568, height: 320 };

test("a phone without anything to switch has no empty bar: content and toasts reach the bottom, one raised as the app starts, too", async ({
  open,
}) => {
  const page = await open("shell-bare");
  const { y, height } = await restingBox(page.getByRole("main"));
  expect(y + height).toBe(PHONE.height);
  const welcome = await restingBox(toast(page, "Welcome back"));
  expect(PHONE.height - welcome.y - welcome.height).toBeLessThan(48);
});

test("what is typed in the view's controls and its focus stay when the phone is turned", async ({
  open,
}) => {
  const page = await open("shell");
  const filter = field(page, "Filter");
  await filter.fill("exam");
  for (const turned of [PHONE_SIDEWAYS, PHONE]) {
    await page.setViewportSize(turned);
    await expect(button(page, "Today")).toBeVisible({
      visible: turned === PHONE,
    });
    await expect(filter).toBeFocused();
    await expect(filter).toHaveValue("exam");
  }
});

test("a field left before the turn does not get the focus back, it would open the keyboard", async ({
  open,
}) => {
  const page = await open("shell");
  const filter = field(page, "Filter");
  await filter.focus();
  await page.getByRole("heading", { name: "Day view" }).click();
  await expect(filter).not.toBeFocused();
  await page.setViewportSize(PHONE_SIDEWAYS);
  await expect(button(page, "Today")).toBeHidden();
  await expect(filter).not.toBeFocused();
});

test("a short screen keeps one row, the views scroll in it with the picked tab in sight", async ({
  open,
}) => {
  const page = await open("shell-crowded");
  await tab(page, "Field-effect transistor").click();
  await page.setViewportSize(SMALL_PHONE_SIDEWAYS);
  await expect.poll(() => taps(page, "Field-effect transistor")).toBe(true);
  expect(await rows(page)).toBe(1);
  expect(await taps(page, "All")).toBe(false);
});

test("on a phone a long name gives way to the buttons", async ({ open }) => {
  const page = await open("shell-crowded");
  const name = await restingBox(
    page.getByText("Semiconductors in the winter semester"),
  );
  const first = await boxOf(page, "Language");
  const last = await boxOf(page, "Settings");
  expect(name.x + name.width).toBeLessThanOrEqual(first.x);
  expect(last.x + last.width).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test("tabs too long for a phone's bar share its width: the short one is whole, the long ones are cut", async ({
  open,
}) => {
  const page = await open("shell-crowded");
  await page.setViewportSize({ width: 360, height: 740 });
  const list = await restingBox(page.getByRole("tablist"));
  expect(list.x + list.width).toBeLessThanOrEqual(360);
  const cut = async (name: string) => {
    const { x, width } = (await tab(page, name).boundingBox())!;
    expect(x).toBeGreaterThanOrEqual(list.x);
    expect(x + width).toBeLessThanOrEqual(list.x + list.width);
    const text = await tab(page, name).getByText(name).boundingBox();
    const whole = await page.evaluate((name) => {
      const probe = document.body.appendChild(document.createElement("span"));
      probe.style.cssText =
        "position:fixed;white-space:nowrap;font-size:14px;font-weight:500";
      probe.textContent = name;
      const { width } = probe.getBoundingClientRect();
      probe.remove();
      return width;
    }, name);
    return text!.width < whole - 1;
  };
  expect(await cut("All")).toBe(false);
  expect(await cut("Diode characteristic")).toBe(true);
  expect(await cut("Field-effect transistor")).toBe(true);
});

test("header, bar and toasts keep clear of the camera, the corners and the home indicator", async ({
  open,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "only Chromium can pretend to have safe areas",
  );
  const page = await open("shell");
  const cdp = await page.context().newCDPSession(page);
  const cutOff = (
    insets: Record<"top" | "bottom" | "left" | "right", number>,
  ) => cdp.send("Emulation.setSafeAreaInsetsOverride", { insets });

  await cutOff({ top: 60, bottom: 40, left: 0, right: 0 });
  await expect
    .poll(async () => (await boxOf(page, "Settings")).y)
    .toBeGreaterThanOrEqual(60);
  const today = await restingBox(button(page, "Today"));
  expect(today.y + today.height).toBeLessThanOrEqual(PHONE.height - 40);

  await page.setViewportSize(PHONE_SIDEWAYS);
  await cutOff({ top: 0, bottom: 40, left: 60, right: 60 });
  await expect
    .poll(async () => (await page.getByText("Planner").last().boundingBox())!.x)
    .toBe(60);
  await button(page, "Copy link").click();
  const copied = await restingBox(toast(page, "Link copied"));
  expect(copied.y + copied.height).toBeLessThan(PHONE_SIDEWAYS.height - 40);
  const settings = await boxOf(page, "Settings");
  expect(settings.x + settings.width / 2).toBeLessThanOrEqual(
    PHONE_SIDEWAYS.width - 60,
  );
});

test("with a font twice as large all buttons and tabs are within a phone's screen, or can be scrolled to", async ({
  open,
}) => {
  const page = await open("shell-crowded");
  await page.addStyleTag({ content: "html { font-size: 32px }" });
  const { width } = page.viewportSize()!;
  for (const one of [
    page.getByRole("button", { name: "Settings", exact: true }),
    tab(page, "Field-effect transistor"),
  ]) {
    await restingBox(one);
    await one.scrollIntoViewIfNeeded();
    const box = await restingBox(one);
    expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
  }
});

test("a long name gives way to the buttons on a phone held sideways with a font twice as large, too", async ({
  open,
}) => {
  const page = await open("look-long-words");
  await page.setViewportSize(PHONE_SIDEWAYS);
  await page.addStyleTag({ content: "html { font-size: 32px }" });
  const settings = page.getByRole("button", { name: "Einstellungen" });
  await settings.scrollIntoViewIfNeeded();
  const { x, width } = await restingBox(settings);
  expect(x + width).toBeLessThanOrEqual(PHONE_SIDEWAYS.width + 1);
});

test("with a font twice as large a long name gives way until all buttons are in sight, also on a small tablet", async ({
  open,
}) => {
  const page = await open("shell-crowded");
  await page.setViewportSize({ width: 744, height: 1133 });
  await page.addStyleTag({ content: "html { font-size: 32px }" });
  const name = page.getByText("Semiconductors in the winter semester");
  await restingBox(name);
  // Its beginning stays in sight: there is room for both.
  expect((await name.boundingBox())!.width).toBeGreaterThan(64);
  for (const one of ["Language", "Settings"]) {
    const { x, width } = await boxOf(page, one);
    expect.soft(x + width, one).toBeLessThanOrEqual(744);
  }
});

test.fail(
  "the demo's name ends before the first button, with a font twice as large, too",
  async ({ demo }) => {
    await demo.setViewportSize({ width: 360, height: 740 });
    const name = demo.getByText("Demo", { exact: true }).last();
    for (const fontSize of ["16px", "32px"]) {
      await demo.addStyleTag({ content: `html { font-size: ${fontSize} }` });
      const { x, width } = await restingBox(name);
      const first = await boxOf(demo, "Groups");
      expect(x + width, fontSize).toBeLessThanOrEqual(first.x);
    }
  },
);
