import { afterEach, expect, test, vi } from "vitest";
import {
  cubicBezier,
  DURATION_IN,
  DURATION_OUT,
  ease,
  EASE,
  easeInOut,
  move,
  slideIn,
} from "./motion";

afterEach(() => document.body.replaceChildren());

const add = (tag: string) => document.body.appendChild(document.createElement(tag));
/** The panel anew: two with one name cannot move. */
const addPanel = () => {
  document.querySelector("aside")?.remove();
  const panel = add("aside");
  panel.dataset.vt = "panel";
  panel.textContent = "Panel";
};
const transition = () => document.documentElement.dataset.transition;
const PATIENT = { timeout: 10_000 };

const pictures = () =>
  document.getAnimations().filter(({ effect }) => (effect as KeyframeEffect).pseudoElement);
/** Stops the movement on its way, so that it does not end by itself however long the test takes */
async function hold() {
  await expect.poll(() => pictures().length, PATIENT).toBeGreaterThan(0);
  pictures().forEach((one) => one.pause());
}
const letEnd = async () => {
  pictures().forEach((one) => one.finish());
  await expect.poll(transition, PATIENT).toBeUndefined();
};

test("scripts move by the easing and the durations of the theme", () => {
  const theme = getComputedStyle(document.documentElement);
  const said = ["--ease-move", "--duration-in", "--duration-out"].map((name) =>
    theme.getPropertyValue(name).trim(),
  );
  expect(said).toEqual([EASE, `${DURATION_IN}ms`, `${DURATION_OUT}ms`]);
});

test("the easing as a function is the same curve", () => {
  const moving = add("div").animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: 1000,
    easing: EASE,
  });
  moving.pause();
  for (const x of [0, 0.1, 0.25, 0.5, 0.9]) {
    moving.currentTime = x * 1000;
    expect(ease(x)).toBeCloseTo(moving.effect!.getComputedTiming().progress!, 4);
  }
  expect([ease(-1), ease(2)]).toEqual([0, 1]);
});

test("curves begin at 0, end at 1, and a straight one changes nothing", () => {
  const straight = cubicBezier(0.3, 0.3, 0.6, 0.6);
  for (const curve of [straight, ease, easeInOut]) expect([curve(0), curve(1)]).toEqual([0, 1]);
  expect(straight(0.42)).toBeCloseTo(0.42);
  expect(easeInOut(0.5)).toBe(0.5);
  expect(easeInOut(0.25) + easeInOut(0.75)).toBeCloseTo(1);
});

test("what slides in waits out its delay at the side it comes from", () => {
  const element = add("div");
  slideIn(element, -1, { distance: 48, delay: 100 });
  const [moving] = element.getAnimations();
  moving!.pause();
  const at = (time: number) => {
    moving!.currentTime = time;
    const { transform, opacity } = getComputedStyle(element);
    return [new DOMMatrix(transform).e, Number(opacity)];
  };
  expect(at(50)).toEqual([-48, 0]);
  expect(at(100 + 559.99)[0]).toBeCloseTo(0);
});

test("without movement the change is there as the call returns, with it a moment later", async () => {
  const change = vi.fn(addPanel);
  const applyNow = vi.fn();
  move(undefined, change, applyNow);
  expect([change, applyNow].map(({ mock }) => mock.calls.length)).toEqual([1, 1]);
  move("panel", change, applyNow);
  expect(change).toHaveBeenCalledOnce();
  expect(transition()).toBe("panel");
  await hold();
  expect([change, applyNow].map(({ mock }) => mock.calls.length)).toEqual([2, 2]);
  await letEnd();
});

test("a second movement ends the first and keeps its own look", async () => {
  move("panel", addPanel, vi.fn());
  await hold();
  const second = vi.fn(addPanel);
  move("panel", second, vi.fn());
  await expect.poll(() => second.mock.calls.length, PATIENT).toBe(1);
  await hold();
  expect(transition()).toBe("panel");
  await letEnd();
});

test("a popup that opens ends the movement, which would lie over it; a tooltip does not", async () => {
  move("panel", addPanel, vi.fn());
  await hold();
  const [tooltip, popup] = [add("div"), add("div")];
  for (const one of [tooltip, popup]) one.popover = "manual";
  tooltip.role = "tooltip";
  popup.role = "menu";
  tooltip.showPopover();
  await new Promise(requestAnimationFrame);
  expect(pictures().length).toBeGreaterThan(0);
  popup.showPopover();
  await expect.poll(transition, PATIENT).toBeUndefined();
});
