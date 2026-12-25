import { createRoot, flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { createArea, createPanels, type Panels } from "./open-state";
import { QUERIES } from "./steps";

const { innerWidth, innerHeight } = window;
beforeEach(() => page.viewport(1600, 900));
afterEach(() => page.viewport(innerWidth, innerHeight));

type Key = "groups" | "notes" | "map";
let dispose: () => void = () => {};
afterEach(() => dispose());
const panelsOf = (
  options?: Parameters<typeof createPanels<Key>>[0],
): Panels<Key> =>
  createRoot((end) => {
    dispose = end;
    return createPanels<Key>(options);
  });
const still = { still: true };

test("a change without movement is there at once", () => {
  const panels = panelsOf();
  panels.show("groups", still);
  expect(panels.open()).toEqual(["groups"]);
  expect(panels.panel("groups").open).toBe(true);
  panels.panel("groups").onClose();
  panels.hideAll(still);
  expect(panels.open()).toEqual([]);
});

test("calls in one handler count one after the other, although each moves later", async () => {
  const panels = panelsOf({ atMost: 2 });
  panels.show("notes");
  panels.show("groups");
  panels.toggle("notes");
  await expect.poll(panels.open).toEqual(["groups"]);
  panels.show("map");
  panels.hide("map");
  await document.activeViewTransition?.finished;
  expect(panels.open()).toEqual(["groups"]);
});

test("a change without movement counts on top of one that is still on its way", async () => {
  const panels = panelsOf({ atMost: 2 });
  panels.show("notes");
  panels.show("groups", still);
  expect(panels.open()).toEqual(["notes", "groups"]);
  await document.activeViewTransition?.finished;
  expect(panels.open()).toEqual(["notes", "groups"]);
});

test("the app's extra change runs once, also when the panel is open already", async () => {
  const panels = panelsOf({ open: ["groups"] });
  let runs = 0;
  panels.show("groups", { also: () => runs++ });
  expect(runs).toBe(1);
  panels.show("notes", { also: () => runs++ });
  await expect.poll(() => runs).toBe(2);
});

test("a narrower window closes the one opened first, a wider one does not bring it back", async () => {
  const panels = panelsOf({ atMost: 2, open: ["groups", "notes"] });
  expect(panels.panel("notes").order).toBe(1);
  await page.viewport(1500, 900);
  await expect.poll(panels.open).toEqual(["notes"]);
  const wider = new Promise((resolve) =>
    matchMedia(QUERIES.twoPanels).addEventListener("change", resolve, {
      once: true,
    }),
  );
  await page.viewport(1600, 900);
  await wider;
  flush();
  expect(panels.open()).toEqual(["notes"]);
  panels.show("groups", still);
  expect(panels.open()).toEqual(["notes", "groups"]);
});

test("an area opens as it was on wide screens, with its list elsewhere", async () => {
  const settings = createArea<"general" | "about">();
  settings.show("about");
  flush();
  settings.toggle();
  flush();
  expect(settings.open()).toBe(false);
  settings.toggle();
  flush();
  expect(settings.area.section).toBe("about");
  settings.hide();
  await page.viewport(800, 900);
  settings.show();
  flush();
  expect([settings.open(), settings.area.section]).toEqual([true, undefined]);
});
