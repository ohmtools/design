import { expect, onTestFinished, test, vi } from "vitest";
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

/** Tells whether a finger pulls a drawer by what the selector finds in it */
function drawerWith(content: string) {
  const drawer = document.createElement("div");
  drawer.innerHTML = content;
  swipeAway(drawer, { may: () => true, leave: () => false });
  const touch = (on: Element, type: string, y?: number) => {
    const touches = y === undefined ? [] : [{ clientX: 100, clientY: y }];
    on.dispatchEvent(
      Object.assign(new Event(type, { bubbles: true }), { touches }),
    );
  };
  return (selector: string) => {
    const on = drawer.querySelector(selector)!;
    touch(on, "touchstart", 100);
    touch(on, "touchmove", 130);
    const pulled = "pulled" in drawer.dataset;
    touch(on, "touchend");
    return pulled;
  };
}

test("a finger pulls the drawer by a tick box and a button, not by what it moves or types in itself", () => {
  const pulls = drawerWith(`
    <button>Save</button>
    <input type="checkbox" />
    <input type="range" />
    <span role="slider"><i></i></span>
    <textarea></textarea>
    <p contenteditable="true"><b>Text</b></p>
    <canvas data-no-swipe></canvas>
  `);
  expect(["button", "[type=checkbox]"].map(pulls)).toEqual([true, true]);
  const held = ["[type=range]", "i", "textarea", "b", "canvas"];
  expect(held.map(pulls)).toEqual(held.map(() => false));
});

test("on a page made larger with two fingers one finger moves the picture, not the drawer", () => {
  const pulls = drawerWith("<button>Save</button>");
  const scale = vi.spyOn(window.visualViewport!, "scale", "get");
  scale.mockReturnValue(2);
  expect(pulls("button")).toBe(false);
  scale.mockReturnValue(1);
  expect(pulls("button")).toBe(true);
});

/** A flick down by 160px in 40ms on 200px of text in a drawer. Is the drawer asked to leave? */
function flick({ scrolledBy }: { scrolledBy: number }) {
  const leave = vi.fn(() => true);
  const drawer = document.createElement("div");
  drawer.innerHTML = `<div style="height: 200px; overflow-y: auto">
    <p style="height: 900px">Text</p>
  </div>`;
  document.body.append(drawer);
  onTestFinished(() => drawer.remove());
  swipeAway(drawer, { may: () => true, leave });
  const scroller = drawer.firstElementChild!;
  scroller.scrollTop = scrolledBy;
  const touch = (type: string, timeStamp: number, y?: number) => {
    const event = new Event(type, { bubbles: true, cancelable: true });
    const touches = y === undefined ? [] : [{ clientX: 100, clientY: y }];
    Object.defineProperties(event, {
      touches: { value: touches },
      timeStamp: { value: timeStamp },
    });
    scroller.firstElementChild!.dispatchEvent(event);
  };
  touch("touchstart", 1000, 100);
  for (const by of [40, 80, 120, 160]) {
    touch("touchmove", 1000 + by / 4, 100 + by);
    scroller.scrollTop = Math.max(0, scrolledBy - by);
  }
  touch("touchend", 1040);
  return leave.mock.calls.length > 0;
}

test("a flick on text that is at its beginning throws the drawer out", () => {
  expect(flick({ scrolledBy: 0 })).toBe(true);
});

test("a flick that scrolls text back to its beginning leaves the drawer open, unless it goes on past the drawer's half", () => {
  expect(flick({ scrolledBy: 60 })).toBe(false);
  expect(flick({ scrolledBy: 30 })).toBe(true);
});
