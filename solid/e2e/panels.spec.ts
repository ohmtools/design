import type { Locator } from "@playwright/test";
import { button, expect, field, restingBox } from "./test";
import { test, panel, width, hasFocus } from "./panels-help";

// Faster, and nothing is missed: how panels move is in panels-motion.spec.ts.
test.use({ contextOptions: { reducedMotion: "reduce" } });

const top = async (element: Locator) => (await restingBox(element)).y;

const liesOnTop = (element: Locator) =>
  element.evaluate((one) => {
    const { left, top, width, height } = one.getBoundingClientRect();
    return one.contains(
      document.elementFromPoint(left + width / 2, top + height / 2),
    );
  });

test("a panel is a page of its own on phones, a sheet from the right on compact screens, a column beside the content on wide ones", async ({
  panels,
  step,
}) => {
  await button(panels, "Groups").click();
  const groups = panel(panels, "Groups");
  const box = await restingBox(groups);
  const screen = panels.viewportSize()!;
  expect(box.y + box.height).toBe(screen.height);
  expect(box.x + box.width).toBe(screen.width);
  if (step !== "wide") expect(box.y).toBe(0);
  expect(Math.round(box.width)).toBe(step === "narrow" ? screen.width : 400);
  await expect(groups.getByText("40 groups")).toBeVisible();
  await button(groups, "Add a group").click();
  await expect(groups.getByText("41 groups")).toBeVisible();

  // The page has its back arrow, the others a close button.
  await expect(button(groups, "Close")).toHaveCount(step === "narrow" ? 0 : 1);
  await expect(button(groups, "Back")).toHaveCount(step === "narrow" ? 1 : 0);
  await button(groups, step === "narrow" ? "Back" : "Close").click();
  await expect(groups).toBeHidden();
  await button(panels, "Add one").click();
  await expect(panels.getByText("Count: 1")).toBeVisible();
});

test("a page or a sheet of a panel takes the focus and keeps Tab from what lies under it, a sidebar does not", async ({
  panels,
  step,
}) => {
  const notes = panel(panels, "Notes");
  const opener = button(panels, "Notes");
  await opener.focus();
  await panels.keyboard.press("Enter");
  await expect(notes).toBeVisible();
  if (step === "wide") return expect(opener).toBeFocused();
  await expect.poll(() => hasFocus(notes)).toBe(true);
  for (let i = 0; i < 6; i++) {
    await panels.keyboard.press("Tab");
    const outside = panels.locator(":focus").and(panels.locator(":not(body)"));
    if ((await outside.count()) > 0) expect(await hasFocus(notes)).toBe(true);
  }
});

test("a panel that names no width takes 340px as a column, 380px as a sheet", async ({
  panels,
  step,
}) => {
  test.skip(step === "narrow", "a page fills the phone");
  await button(panels, "Notes").click();
  expect(await width(panel(panels, "Notes"))).toBe(step === "wide" ? 340 : 380);
});

test("a press beside a panel's sheet closes it and does nothing else, Esc closes it, too", async ({
  panels,
  step,
}) => {
  test.skip(step !== "compact", "only compact screens show a panel as a sheet");
  const groups = panel(panels, "Groups");
  const addOne = await restingBox(button(panels, "Add one"));
  await button(panels, "Groups").click();
  await panels.mouse.click(addOne.x + 5, addOne.y + 5);
  await expect(groups).toBeHidden();
  await expect(panels.getByText("Count: 0")).toBeVisible();
  await button(panels, "Groups").click();
  await panels.keyboard.press("Escape");
  await expect(groups).toBeHidden();
});

test("a sub view has a back arrow on every step and opens at its beginning, the main view is back where it was scrolled to", async ({
  panels,
  step,
}) => {
  await button(panels, "Groups").click();
  const row = button(panels, "Group 30");
  await row.scrollIntoViewIfNeeded();
  const before = await top(row);
  await row.click();
  const sub = panel(panels, "Group 30");
  await expect(sub.getByText("Member 1", { exact: true })).toBeInViewport();
  await expect(button(sub, "Close")).toHaveCount(step === "narrow" ? 0 : 1);
  await sub.getByText("Member 40").scrollIntoViewIfNeeded();
  await button(sub, "Back").click();
  await expect(panel(panels, "Groups")).toBeVisible();
  await expect(row).toBeInViewport();
  expect(await top(row)).toBeCloseTo(before, 0);
});

test("on a phone Esc does what the back arrow does, one level per press", async ({
  panels,
  step,
}) => {
  test.skip(step !== "narrow", "only phones show a panel as a page");
  await button(panels, "Groups").click();
  await button(panels, "Group 3").click();
  await expect(panel(panels, "Group 3")).toBeVisible();
  await panels.keyboard.press("Escape");
  await expect(panel(panels, "Groups")).toBeVisible();
  await panels.keyboard.press("Escape");
  await expect(panel(panels, "Groups")).toBeHidden();
});

test("a panel opened from another one takes its place where there is room for one", async ({
  panels,
  step,
}) => {
  await button(panels, "Groups").click();
  await button(panels, "Show the notes").click();
  const notes = panel(panels, "Notes");
  await expect(notes).toBeVisible();
  await expect(panel(panels, "Groups")).toBeHidden();
  await button(notes, step === "narrow" ? "Back" : "Close").click();
  await expect(notes).toBeHidden();
  await button(panels, "Add one").click();
  await expect(panels.getByText("Count: 1")).toBeVisible();
});

test("the focus an app puts into the panel it opens stays there, a sheet does not take it", async ({
  panels,
  step,
}) => {
  test.skip(step !== "compact", "a sheet is what would take it");
  await button(panels, "Write a note").click();
  await restingBox(panel(panels, "Notes"));
  await expect(field(panels, "Note")).toBeFocused();
});

test("what is typed, focused and scrolled in a panel stays as another element shows it", async ({
  panels,
  step,
}) => {
  test.skip(step === "wide", "devices are turned from the other steps");
  const upright = panels.viewportSize()!;
  const turned =
    step === "narrow"
      ? { width: 844, height: 390 }
      : { width: 1194, height: 834 };
  await button(panels, "Notes").click();
  const note = field(panels, "Note");
  const heading = panels.getByRole("heading", { name: "Notes" });
  const place = async () => (await top(note)) - (await top(heading));
  await note.fill("Bring the ruler");
  await panels.keyboard.press("Home");
  // Where the turned phone has it in sight, too.
  await panel(panels, "Notes")
    .getByText("Line 20")
    .evaluate((line) => line.scrollIntoView());
  const before = await place();
  for (const size of [turned, upright]) {
    await panels.setViewportSize(size);
    await expect(note).toHaveValue("Bring the ruler");
    await expect(note).toBeFocused();
    await expect.poll(place).toBeCloseTo(before, 0);
  }
  await panels.keyboard.type("Then: ");
  await expect(note).toHaveValue("Then: Bring the ruler");
});

test("the settings opened from a panel cover it, and it is back where it was as they close", async ({
  panels,
  step,
}) => {
  test.skip(
    step === "wide",
    "the settings are a dialog over the sidebar there",
  );
  await button(panels, "Groups").click();
  const opener = button(panels, "Show the constants");
  await opener.scrollIntoViewIfNeeded();
  const before = await top(opener);
  await opener.click();
  await expect(panel(panels, "Constants")).toContainText("c = 3");
  await expect.poll(() => liesOnTop(panel(panels, "Constants"))).toBe(true);
  await button(panel(panels, "Constants"), "Back").click();
  await button(panel(panels, "Settings"), "Back").click();
  await expect(panel(panels, "Settings")).toBeHidden();
  await expect(opener).toBeFocused();
  expect(await top(opener)).toBeCloseTo(before, 0);
});
