import { renderHook } from "@solidjs/testing-library";
import { createRoot, createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vitest";
import { followFocus } from "./last-used";
import { createOpening } from "./opening";

const button = (name: string) =>
  [...document.querySelectorAll("button")].find(
    (one) => one.textContent === name,
  )!;

let stop: () => void;
beforeEach(() => {
  stop = createRoot((dispose) => {
    followFocus();
    return dispose;
  });
  document.body.innerHTML = ["More", "Open", "Switch", "Close", "Later"]
    .map((name) => `<button>${name}</button>`)
    .join("");
  document.body.insertAdjacentHTML("beforeend", `<input />`);
});
afterEach(() => {
  stop();
  document.body.replaceChildren();
});

function createExample() {
  const [open, setOpen] = createSignal<boolean | string>(false);
  const { result: opening } = renderHook(() => createOpening(open));
  return {
    opening,
    set: (value: boolean | string) => (setOpen(value), flush()),
  };
}

test("each opening has a higher number than those before, and none once it is closed", () => {
  const [one, two] = [createExample(), createExample()];
  two.set(true);
  one.set(true);
  expect(one.opening()!.order).toBeGreaterThan(two.opening()!.order);
  const { order } = two.opening()!;
  two.set(false);
  expect(two.opening()).toBeUndefined();
  two.set(true);
  expect(two.opening()!.order).toBeGreaterThan(order);
});

test("the focus goes to what opened it, whatever is used later, or to what was used before if that is gone", () => {
  const { opening, set } = createExample();
  button("More").focus();
  button("Open").focus();
  set(true);
  button("Later").focus();
  expect(opening()!.opener()).toBe(button("Open"));
  button("Open").remove();
  expect(opening()!.opener()).toBe(button("More"));
});

test("showing something else in turn is the same opening, but the focus goes to what switched it", () => {
  const { opening, set } = createExample();
  button("Open").focus();
  set("groups");
  const { order } = opening()!;
  button("Later").focus();
  button("Switch").focus();
  set("notes");
  expect(opening()!.order).toBe(order);
  expect(opening()!.opener()).toBe(button("Switch"));
  button("Switch").remove();
  expect(opening()!.opener(), "not what was merely used in between").toBe(
    button("Open"),
  );
});

test("a field gets the focus back only if it opened it, and not on a phone, where that opens the keyboard", () => {
  const { opening, set } = createExample();
  const field = document.querySelector("input")!;
  const press = (pointerType: string) =>
    document.body.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, pointerType }),
    );
  press("mouse");
  button("More").focus();
  field.focus();
  set(true);
  expect(opening()!.opener()).toBe(field);
  press("touch");
  expect(opening()!.opener()).toBe(button("More"));
  press("mouse");
  set(false);
  button("Open").focus();
  set(true);
  button("Open").remove();
  expect(opening()!.opener(), "not one used before").toBe(button("More"));
});
