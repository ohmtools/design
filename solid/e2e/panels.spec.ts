import type { Locator, Page } from "@playwright/test";
import { button, expect, field, restingBox, test as base } from "./test";

const test = base.extend<{ panels: Page }>({
  panels: async ({ open }, use) => use(await open("panels")),
});

// Faster, and nothing is missed: how panels move is in panels-motion.spec.ts.
test.use({ contextOptions: { reducedMotion: "reduce" } });

/** A page of its own and a sidebar are regions, a sheet is a dialog */
const panel = (page: Page, name: string) =>
  page
    .getByRole("region", { name, exact: true })
    .or(page.getByRole("dialog", { name, exact: true }));
const width = async (element: Locator) =>
  Math.round((await restingBox(element)).width);
const top = async (element: Locator) => (await restingBox(element)).y;
const edge = (page: Page, name: string) =>
  panel(page, name).getByRole("separator", { name: "Width" });

const liesOnTop = (element: Locator) =>
  element.evaluate((one) => {
    const { left, top, width, height } = one.getBoundingClientRect();
    return one.contains(
      document.elementFromPoint(left + width / 2, top + height / 2),
    );
  });
const hasFocus = (element: Locator) =>
  element.evaluate((one) => one.contains(document.activeElement));

const WIDE_FOR_TWO = { width: 1600, height: 900 };

async function dragBy(page: Page, handle: Locator, by: number) {
  const { x, y, height } = await restingBox(handle);
  await page.mouse.move(x + 1, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + 1 + by, y + height / 2, { steps: 4 });
  await page.mouse.up();
}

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

test("the focus stays in the panel as its view changes, so the arrow keys scroll what came", async ({
  panels,
  step,
}) => {
  test.skip(step !== "wide", "the same on every step");
  await button(panels, "Groups").click();
  await button(panels, "Group 3").focus();
  await panels.keyboard.press("Enter");
  const first = panels.getByText("Member 1", { exact: true });
  await expect(first).toBeInViewport();
  await panels.keyboard.press("PageDown");
  await expect(first).not.toBeInViewport();
  await button(panels, "Back").focus();
  await panels.keyboard.press("Enter");
  await expect(panel(panels, "Groups")).toBeVisible();
  expect(await hasFocus(panel(panels, "Groups"))).toBe(true);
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

test("a sidebar takes the width its edge is dragged to within its range, remembers it on this device, and a double click returns it to its own", async ({
  panels,
  step,
}) => {
  test.skip(step !== "wide", "only a sidebar is resized");
  const groups = panel(panels, "Groups");
  const stored = () =>
    panels.evaluate(() => localStorage.getItem("demo.panels.groups"));
  await button(panels, "Groups").click();
  await dragBy(panels, edge(panels, "Groups"), -100);
  expect(await width(groups)).toBe(500);
  expect(await stored(), "the form people's devices hold already").toBe("500");
  await panels.reload();
  await button(panels, "Groups").click();
  expect(await width(groups)).toBe(500);
  await button(panels, "Notes").click();
  expect(await width(panel(panels, "Notes")), "another panel has its own").toBe(
    340,
  );

  await button(panels, "Groups").click();
  await dragBy(panels, edge(panels, "Groups"), -300);
  expect(await width(groups)).toBe(560);
  await dragBy(panels, edge(panels, "Groups"), 500);
  expect(await width(groups)).toBe(300);
  await edge(panels, "Groups").dblclick();
  expect(await width(groups)).toBe(400);
  expect(await stored(), "a later version may start with another one").toBe(
    null,
  );
});

test("a sidebar that goes while its edge is dragged ends the drag: text can be selected again, the width reached stays", async ({
  panels,
  step,
}) => {
  test.skip(step !== "wide", "only a sidebar is resized");
  await button(panels, "Groups").click();
  const { x, y } = await restingBox(edge(panels, "Groups"));
  await panels.mouse.move(x + 1, y + 300);
  await panels.mouse.down();
  await panels.mouse.move(x - 49, y + 300, { steps: 2 });
  const page = () =>
    panels.evaluate(() => {
      const { cursor, userSelect, webkitUserSelect } = getComputedStyle(
        document.documentElement,
      );
      return [cursor, userSelect ?? webkitUserSelect];
    });
  await expect.poll(page).toEqual(["col-resize", "none"]);
  await panels.setViewportSize({ width: 834, height: 900 });
  await expect(edge(panels, "Groups")).toHaveCount(0);
  await expect.poll(page).toEqual(["auto", "auto"]);
  await panels.mouse.up();
  await panels.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(() => width(panel(panels, "Groups"))).toBe(450);
});

test("the edge works with the keyboard and tells a screen reader the width and its bounds", async ({
  panels,
  step,
}) => {
  test.skip(step !== "wide", "only a sidebar is resized");
  await button(panels, "Groups").click();
  const groups = edge(panels, "Groups");
  await groups.focus();
  for (const [key, value] of [
    ["ArrowLeft", 416],
    ["ArrowRight", 400],
    ["Shift+ArrowLeft", 464],
    ["Alt+ArrowLeft", 464], // the browser's own key for back
    ["End", 560],
    ["Home", 300],
  ] as const) {
    await panels.keyboard.press(key);
    await expect(groups, key).toHaveAttribute("aria-valuenow", String(value));
    expect(await width(panel(panels, "Groups")), key).toBe(value);
  }
  await expect(groups).toHaveAttribute("aria-valuemin", "300");
  await expect(groups).toHaveAttribute("aria-valuemax", "560");
});

test("the content keeps half of a narrower window, and the sidebar has its width back in a wider one", async ({
  panels,
  step,
}) => {
  test.skip(step !== "wide", "only a sidebar stands beside the content");
  const groups = panel(panels, "Groups");
  await button(panels, "Groups").click();
  await edge(panels, "Groups").focus();
  await panels.keyboard.press("End");
  expect(await width(groups)).toBe(560);
  await panels.setViewportSize({ width: 1024, height: 768 });
  await expect.poll(() => width(groups)).toBe(512);
  await panels.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(() => width(groups)).toBe(560);
});

test("a column made wider takes the room from the other one down to that one's minimum, whose own width comes back", async ({
  panels,
  step,
}) => {
  test.skip(step !== "wide", "two columns need a wide window");
  await panels.setViewportSize(WIDE_FOR_TWO);
  const [groups, notes] = [panel(panels, "Groups"), panel(panels, "Notes")];
  await button(panels, "Notes, then groups").click();
  expect(await width(groups)).toBe(400);
  expect(await width(notes)).toBe(340);
  await dragBy(panels, edge(panels, "Groups"), -90);
  expect(await width(groups), "follows the pointer").toBe(490);
  expect(await width(notes)).toBe(310);
  await edge(panels, "Groups").focus();
  await panels.keyboard.press("End");
  await expect.poll(() => width(groups)).toBe(520);
  await expect(edge(panels, "Groups")).toHaveAttribute("aria-valuenow", "520");
  await expect(edge(panels, "Notes")).toHaveAttribute("aria-valuenow", "280");
  await button(groups, "Close").click();
  await expect(groups).toBeHidden();
  expect(await width(notes)).toBe(340);
});

test("a third panel closes the one opened first, the newest stands on the right, and a narrower window keeps only that one", async ({
  panels,
  step,
}) => {
  test.skip(step !== "wide", "two panels need a wide window");
  await panels.setViewportSize(WIDE_FOR_TWO);
  await button(panels, "Notes, then groups").click();
  const [groups, notes, map] = ["Groups", "Notes", "Map"].map((name) =>
    panel(panels, name),
  );
  expect((await restingBox(groups!)).x).toBeGreaterThan(
    (await restingBox(notes!)).x,
  );
  await button(panels, "Map").click();
  await expect(notes!).toBeHidden();
  expect((await restingBox(map!)).x).toBeGreaterThan(
    (await restingBox(groups!)).x,
  );
  await panels.setViewportSize({ width: 1590, height: 900 });
  await expect(groups!).toBeHidden();
  await expect(map!).toBeVisible();
  await panels.setViewportSize(WIDE_FOR_TWO);
  await expect(map!).toBeVisible();
  await expect(groups!, "it does not come back by itself").toBeHidden();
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

test("nothing in a sidebar lies over the settings, whatever `z-index` an app gives it", async ({
  panels,
  step,
}) => {
  test.skip(step !== "wide", "only a sidebar stays beside the settings");
  await button(panels, "Map").click();
  const legend = panels.getByText("Where everything is");
  const { x, y, height } = await restingBox(legend);
  await button(panels, "Settings").click();
  const box = await restingBox(
    panels.getByRole("dialog", { name: "Settings" }),
  );
  expect(box.x + box.width).toBeGreaterThan(x + 60);
  const seen = () =>
    panels.screenshot({ clip: { x: x + 4, y, width: 50, height } });
  const before = await seen();
  await legend.evaluate((one) => (one.style.zIndex = "auto"));
  expect((await seen()).equals(before)).toBe(true);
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
