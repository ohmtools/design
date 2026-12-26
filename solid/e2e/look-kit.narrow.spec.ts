import { expect, field, test } from "./test";
import { openKit, ground, checkbox } from "./look-kit-help";

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("fields are as wide as their column, and 16px on phones, or iOS zooms in on them", async ({
  open,
}) => {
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
}) => {
  const page = await openKit(open);
  const box = checkbox(ground(page, "On the page"), "Only on demand");
  await box.scrollIntoViewIfNeeded();
  const { x, y, height } = (await box.boundingBox())!;
  await page.touchscreen.tap(x - 8, y + height / 2);
  await expect(box).toBeChecked();
  await page.touchscreen.tap(x + 4, y - 5);
  await expect(box).not.toBeChecked();
});

test("a finger that misses a slider by a few pixels still moves it", async ({
  open,
}) => {
  const page = await openKit(open);
  const kit = ground(page, "On the page");
  const slider = kit.getByRole("slider", { name: "Time" });
  await expect(slider).toHaveAttribute("aria-valuetext", "t = 0.3 T");
  const track = kit.locator("[data-slot=slider-track]");
  await track.scrollIntoViewIfNeeded();
  const { x, y, width, height } = (await track.boundingBox())!;
  // As far off as a finger may be from a checkbox
  await page.touchscreen.tap(x + width - 9, y + height / 2 + 10);
  await expect(slider).toHaveAttribute("aria-valuetext", "t = 1 T");
});
