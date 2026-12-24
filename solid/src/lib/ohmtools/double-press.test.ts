import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ignoreDoublePress, watchPresses } from "./double-press";

let stop: () => void;
beforeEach(() => {
  stop = watchPresses();
});
afterEach(() => {
  stop();
  vi.useRealTimers();
  document.body.replaceChildren();
});

/** Two buttons, the upper one in a popup that closes under the finger */
function overEachOther() {
  document.body.innerHTML = "<div><button>Delete</button></div><button>Save</button>";
  const [popup, under] = document.body.children as unknown as [HTMLElement, HTMLButtonElement];
  const saved = vi.fn();
  under.addEventListener("click", saved);
  return { popup, upper: popup.querySelector("button")!, under, saved };
}

function press(target: Element, clientX = 50, clientY = 50) {
  const at = { bubbles: true, cancelable: true, clientX, clientY };
  target.dispatchEvent(new PointerEvent("pointerdown", at));
  target.dispatchEvent(new PointerEvent("pointerup", at));
  target.dispatchEvent(new MouseEvent("click", { ...at, detail: 1 }));
}

test("the second half of a double press does not count for what lay under the popup", () => {
  const { popup, upper, under, saved } = overEachOther();
  press(upper);
  ignoreDoublePress(popup);
  press(under, 53, 48);
  expect(saved).not.toHaveBeenCalled();
  press(under, 53, 48);
  expect(saved).toHaveBeenCalledOnce();
});

test("a press somewhere else or later counts, and one after a press beside the popup", () => {
  const { popup, upper, under, saved } = overEachOther();
  press(upper);
  ignoreDoublePress(popup);
  press(under, 200, 50);
  expect(saved).toHaveBeenCalledTimes(1);

  vi.useFakeTimers({ toFake: ["performance"] });
  press(upper);
  ignoreDoublePress(popup);
  vi.advanceTimersByTime(600);
  press(under);
  expect(saved).toHaveBeenCalledTimes(2);

  press(under);
  ignoreDoublePress(popup);
  press(under);
  expect(saved).toHaveBeenCalledTimes(4);
});
