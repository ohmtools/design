import type { Locator, Page } from "@playwright/test";
import { button, expect, restingBox } from "./test";
import { test, panel, width, hasFocus } from "./panels-help";

// Faster, and nothing is missed: how panels move is in panels-motion.spec.ts.
test.use({ contextOptions: { reducedMotion: "reduce" } });

const edge = (page: Page, name: string) =>
  panel(page, name).getByRole("separator", { name: "Sidebar width" });

const WIDE_FOR_TWO = { width: 1600, height: 900 };

async function dragBy(page: Page, handle: Locator, by: number) {
  const { x, y, height } = await restingBox(handle);
  await page.mouse.move(x + 1, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + 1 + by, y + height / 2, { steps: 4 });
  await page.mouse.up();
}

test("the focus stays in the panel as its view changes, so the arrow keys scroll what came", async ({
  panels,
}) => {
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
  await expect.poll(() => hasFocus(panel(panels, "Groups"))).toBe(true);
});

test("a sidebar takes the width its edge is dragged to within its range, remembers it on this device, and a double click returns it to its own", async ({
  panels,
}) => {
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

test("the edge follows the finger that came first, a second one on it changes nothing", async ({
  panels,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "needs real touches");
  await button(panels, "Groups").click();
  const groups = panel(panels, "Groups");
  const { x, y } = await restingBox(edge(panels, "Groups"));
  const client = await panels.context().newCDPSession(panels);
  const touch = (
    type: "touchStart" | "touchMove" | "touchEnd",
    ...fingers: [id: number, x: number, y: number][]
  ) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: fingers.map(([id, x, y]) => ({ id, x, y })),
    });
  await touch("touchStart", [0, x + 1, y + 300]);
  await touch("touchMove", [0, x - 49, y + 300]);
  await expect.poll(() => width(groups)).toBe(450);
  await touch("touchStart", [0, x - 49, y + 300], [1, x - 43, y + 500]);
  await touch("touchMove", [0, x - 59, y + 300], [1, x - 43, y + 500]);
  await expect.poll(() => width(groups)).toBe(460);
  // The second finger goes up.
  await touch("touchMove", [0, x - 69, y + 300]);
  await expect.poll(() => width(groups)).toBe(470);
  await expect(panels.locator("html")).toHaveClass(/select-none/);
  await touch("touchEnd");
  await expect(panels.locator("html")).not.toHaveClass(/select-none/);
});

test("a sidebar that goes while its edge is dragged ends the drag: text can be selected again, the width reached stays", async ({
  panels,
}) => {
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
}) => {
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
}) => {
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
}) => {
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
}) => {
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

test("nothing in a sidebar lies over the settings, whatever `z-index` an app gives it", async ({
  panels,
}) => {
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
