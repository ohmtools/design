import { expect, test } from "vitest";
import { exitDuration, leaves, swipeAway } from "./swipe";

test("a drawer let go leaves after a fast swipe or past its half, and only downwards", () => {
  const height = 400;
  expect(leaves({ pulled: 40, speed: 0, height })).toBe(false);
  expect(leaves({ pulled: 40, speed: 1, height })).toBe(true);
  expect(leaves({ pulled: 250, speed: 0, height })).toBe(true);
  expect(leaves({ pulled: 250, speed: -0.5, height })).toBe(false);
  expect(leaves({ pulled: 0, speed: 1, height })).toBe(false);
});

test("the way out goes on at the finger's speed, never slower than without a swipe", () => {
  expect(exitDuration(300, 1)).toBe(300);
  expect(exitDuration(300, 8)).toBe(120);
  expect(exitDuration(300, 0)).toBe(400);
});

test("a finger pulls the drawer by a tick box and a button, not by what it moves or types in itself", () => {
  const drawer = document.createElement("div");
  drawer.innerHTML = `
    <button>Save</button>
    <input type="checkbox" />
    <input type="range" />
    <span role="slider"><i></i></span>
    <textarea></textarea>
    <p contenteditable="true"><b>Text</b></p>
    <canvas data-no-swipe></canvas>
  `;
  swipeAway(drawer, { may: () => true, leave: () => false });
  const touch = (on: Element, type: string, y?: number) => {
    const touches = y === undefined ? [] : [{ clientX: 100, clientY: y }];
    on.dispatchEvent(
      Object.assign(new Event(type, { bubbles: true }), { touches }),
    );
  };
  const pulls = (selector: string) => {
    const on = drawer.querySelector(selector)!;
    touch(on, "touchstart", 100);
    touch(on, "touchmove", 130);
    const pulled = "pulled" in drawer.dataset;
    touch(on, "touchend");
    return pulled;
  };
  expect(["button", "[type=checkbox]"].map(pulls)).toEqual([true, true]);
  const held = ["[type=range]", "i", "textarea", "b", "canvas"];
  expect(held.map(pulls)).toEqual(held.map(() => false));
});
