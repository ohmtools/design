import type { Page } from "@playwright/test";
import { button, expect, test } from "./test";
import { enter, leave, OPEN, resize, settled, SIZES } from "./look-checks";

const PHONE = SIZES[0];
const DESKTOP = SIZES.at(-1)!;
const ALL = Object.values(OPEN);
/** On a phone every popup is the same drawer: one with something behind it and one without do */
const PHONE_KINDS = [OPEN.question, OPEN.panel, OPEN.settings];

test.skip(({ step }) => step !== "wide", "each test sets its sizes itself");

test("for less motion nothing moves and no view transition runs: popups, panels, settings, toasts, views", async ({
  page,
  open,
}) => {
  const seen = await watchMovement(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open();
  for (const size of [PHONE, DESKTOP]) {
    await resize(page, size);
    await goOver(page, ALL);
  }
  const { moves, viewTransitions } = await seen();
  expect(moves.filter(({ duration, turns }) => duration * turns > 1)).toEqual(
    [],
  );
  expect(viewTransitions).toBe(0);
});

for (const [where, size, states] of [
  ["a phone", PHONE, PHONE_KINDS],
  ["a desktop", DESKTOP, ALL],
] as const)
  test(`on ${where} nothing moves longer than 560 ms or in a loop`, async ({
    page,
    open,
  }) => {
    const seen = await watchMovement(page);
    await open();
    await resize(page, size);
    await goOver(page, states);
    const { moves } = await seen();
    expect(
      moves.filter(({ duration, turns }) => duration * turns > 560),
    ).toEqual([]);
    expect(moves.some(({ duration }) => duration === 560)).toBe(true);
  });

test("the tabs' mark glides to a picked tab in 560 ms, but is in place at once as the layout changes", async ({
  open,
}) => {
  const page = await open("look-kit");
  const scale = page.getByRole("tablist").nth(1);
  const glides = () =>
    scale.evaluate(async (list) => {
      const durations = new Set<unknown>();
      for (let i = 0; i < 10; i++) {
        for (const { effect } of list.getAnimations({ subtree: true }))
          if ((effect as KeyframeEffect).target?.getAttribute("role") !== "tab")
            durations.add(effect!.getTiming().duration);
        await new Promise(requestAnimationFrame);
      }
      return [...durations];
    });
  await scale.getByRole("tab", { name: "Logarithmic" }).click();
  expect(await glides()).toEqual([560]);
  await settled(page);
  await page.getByRole("tab", { name: "Deutsch" }).click();
  await expect(scale.getByRole("tab", { name: "Logarithmisch" })).toBeVisible();
  expect(await glides(), "the labels have changed").toEqual([]);
});

/** Watches from the page's first frame on what moves there */
async function watchMovement(page: Page) {
  await page.addInitScript(() => {
    const seen = { moves: new Map<string, object>(), viewTransitions: 0 };
    Object.assign(window, { seen });
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (update) => {
      seen.viewTransitions++;
      return start(update);
    };
    const look = () => {
      for (const { effect } of document.getAnimations()) {
        const { target, pseudoElement } = effect as KeyframeEffect;
        const { duration, iterations: turns } = effect!.getComputedTiming();
        const text = target?.textContent?.trim().slice(0, 40);
        const move = {
          duration,
          turns,
          part: pseudoElement ?? target?.localName,
          text,
        };
        seen.moves.set(JSON.stringify(move), move);
      }
      requestAnimationFrame(look);
    };
    look();
  });
  return () =>
    page.evaluate(() => {
      type Move = {
        duration: number;
        turns: number;
        part: string;
        text: string;
      };
      const { moves, viewTransitions } = (
        window as unknown as {
          seen: { moves: Map<string, Move>; viewTransitions: number };
        }
      ).seen;
      return { moves: [...moves.values()], viewTransitions };
    });
}

async function goOver(page: Page, states: readonly (typeof ALL)[number][]) {
  await page.getByRole("tab", { name: "Popups" }).click();
  await button(page, "More").click();
  for (const state of states) {
    await enter(page, state);
    await leave(page, state);
  }
  await button(page, "Actions").click();
  await page.getByText("Delete an item").click();
  await expect(button(page, "Undo")).toBeVisible();
  await settled(page);
  await button(page, "Undo").click();
  await expect(button(page, "Undo")).toBeHidden();
  await page.getByRole("tab", { name: "Text" }).click();
  await settled(page);
}
