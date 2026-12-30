import type { Page } from "@playwright/test";
import { panel, test } from "./panels-help";
import { button, expect } from "./test";

const still = (page: Page) =>
  page.evaluate(async () => {
    for (
      let frames = 0;
      frames < 3;
      frames = document.getAnimations().length ? 0 : frames + 1
    )
      await new Promise(requestAnimationFrame);
  });

/** Holds what moves at the start or the end of its way and tells how far off it is and for how long it moves */
const held = (page: Page, at: "start" | "end") =>
  page.evaluate(
    (at) =>
      document.getAnimations().map((animation) => {
        const { target, pseudoElement } = animation.effect as KeyframeEffect;
        const duration = Number(animation.effect!.getTiming().duration);
        animation.pause();
        animation.currentTime = at === "start" ? 0 : duration - 0.01;
        const { transform, translate } = getComputedStyle(
          target!,
          pseudoElement,
        );
        const by = new DOMMatrix(transform).e + (parseFloat(translate) || 0);
        return { by: Math.round(by), duration };
      }),
    at,
  );
/** A view transition's lie over everything. */
const picturesOverThePage = (page: Page) =>
  page.evaluate(
    () =>
      document
        .getAnimations()
        .filter(({ effect }) =>
          /view-transition/.test((effect as KeyframeEffect).pseudoElement!),
        ).length,
  );
const goOn = (page: Page) =>
  page.evaluate(() =>
    document.getAnimations().forEach((animation) => animation.finish()),
  );

test("a panel comes in from the right in 560 ms and goes back to the right in 400", async ({
  panels,
  step,
}) => {
  const fromTheRight = (at: "start" | "end") => async () => [
    ...new Set(
      (await held(panels, at)).flatMap(({ by, duration }) =>
        by > 0 ? duration : [],
      ),
    ),
  ];
  await button(panels, "Groups").click();
  await expect.poll(fromTheRight("start")).toEqual([560]);
  await goOn(panels);
  await still(panels);
  await button(
    panel(panels, "Groups"),
    step === "narrow" ? "Back" : "Close",
  ).click();
  await expect.poll(fromTheRight("end")).toEqual([400]);
});

test("the content takes clicks while a sidebar comes in beside it, and a popup opened meanwhile ends the movement, which would lie over it", async ({
  panels,
  step,
}) => {
  test.skip(step !== "wide", "only a sidebar leaves the content in sight");
  await button(panels, "Groups").click();
  await expect
    .poll(async () => (await held(panels, "start")).length)
    .toBeGreaterThan(0);
  await button(panels, "Add one").click();
  await expect(panels.getByText("Count: 1")).toBeVisible();
  expect(
    (await held(panels, "start")).length,
    "still on its way",
  ).toBeGreaterThan(0);
  await button(panels, "Actions").click();
  await expect(panels.getByText("Add ten")).toBeVisible();
  await expect.poll(() => picturesOverThePage(panels)).toBe(0);
});

test.fail(
  "the settings opened while a sidebar comes in end the movement, too, and the sidebar stays",
  async ({ panels, step }) => {
    test.skip(step !== "wide", "elsewhere the panel covers their button");
    await button(panels, "Groups").click();
    await expect
      .poll(async () => (await held(panels, "start")).length)
      .toBeGreaterThan(0);
    await button(panels, "Settings").click();
    await expect(
      panels.getByRole("dialog", { name: "Settings" }),
    ).toBeVisible();
    await expect
      .poll(() => picturesOverThePage(panels), { timeout: 1000 })
      .toBe(0);
    await panels.keyboard.press("Escape");
    await expect(panel(panels, "Groups")).toBeVisible();
  },
);

test.fail(
  "a sidebar keeps its width while another one comes in beside it or goes",
  async ({ panels, step }) => {
    test.skip(step !== "wide", "elsewhere there is one at a time");
    await panels.setViewportSize({ width: 1700, height: 900 });
    const widths = async (at: "start" | "end") => {
      await held(panels, at);
      return panels.evaluate(() =>
        document.getAnimations().flatMap(({ effect }) => {
          const { target, pseudoElement } = effect as KeyframeEffect;
          return pseudoElement?.startsWith("::view-transition-group")
            ? [[pseudoElement, getComputedStyle(target!, pseudoElement).width]]
            : [];
        }),
      );
    };
    await button(panels, "Groups").click();
    await expect(panel(panels, "Groups")).toBeVisible();
    await still(panels);
    for (const press of [
      button(panels, "Notes"),
      button(panel(panels, "Notes"), "Close"),
    ]) {
      await press.click();
      await expect.poll(() => widths("start")).not.toEqual([]);
      expect(await widths("end")).toEqual(await widths("start"));
      await goOn(panels);
      await still(panels);
    }
  },
);

test("a panel's button pressed again while the panel still comes in closes it", async ({
  panels,
  step,
}) => {
  test.skip(step !== "wide", "the panel covers its button elsewhere");
  await button(panels, "Groups").click();
  await expect
    .poll(async () => (await held(panels, "start")).length)
    .toBeGreaterThan(0);
  await button(panels, "Groups").click();
  await expect(panel(panels, "Groups")).toBeHidden();
  await goOn(panels);
  await still(panels);
  await expect(panel(panels, "Groups")).toBeHidden();
  await expect(button(panels, "Groups")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});

test("nothing moves for a person who asked for less motion", async ({
  panels,
  step,
}) => {
  await panels.emulateMedia({ reducedMotion: "reduce" });
  const longest = (name: string) =>
    panels.evaluate(async (name) => {
      const press = [...document.querySelectorAll("button")].find(
        (one) => one.ariaLabel === name,
      )!;
      press.click();
      let longest = 0;
      for (let frame = 0; frame < 8; frame++) {
        await new Promise(requestAnimationFrame);
        for (const { effect } of document.getAnimations())
          longest = Math.max(longest, Number(effect!.getTiming().duration));
      }
      return longest;
    }, name);
  expect(await longest("Groups")).toBeLessThan(1);
  await expect(panel(panels, "Groups")).toBeVisible();
  expect(await longest(step === "narrow" ? "Back" : "Close")).toBeLessThan(1);
  await expect(panel(panels, "Groups")).toBeHidden();
});

test("for less motion a panel is at its place in each frame it is seen in", async ({
  panels,
  step,
}) => {
  await panels.emulateMedia({ reducedMotion: "reduce" });
  const placesAfter = (name: string) =>
    panels.evaluate(async (name) => {
      [...document.querySelectorAll("button")]
        .find((one) => one.ariaLabel === name)!
        .click();
      const places = new Set<number>();
      for (let frame = 0; frame < 20; frame++) {
        await new Promise(requestAnimationFrame);
        const shown = document.querySelector("[data-cover]");
        if (shown) places.add(shown.getBoundingClientRect().right);
      }
      return [...places];
    }, name);
  const { width } = panels.viewportSize()!;
  expect(await placesAfter("Groups")).toEqual([width]);
  for (const place of await placesAfter(step === "narrow" ? "Back" : "Close"))
    expect(place).toBe(width);
});
