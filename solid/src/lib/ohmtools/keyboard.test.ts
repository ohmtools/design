import { expect, onTestFinished, test, vi } from "vitest";
import { keepFieldsAboveKeyboard, liftAbove } from "./keyboard";
import { swipeAway } from "./swipe";

const WINDOW = 800;
const lifted = (
  keyboard: number,
  field: [number, number],
  ...descriptions: [number, number][]
) => {
  const span = ([top, height]: [number, number]) => ({
    top,
    bottom: top + height,
  });
  const seen = { top: 0, bottom: WINDOW - keyboard };
  return liftAbove(seen, keyboard, span(field), descriptions.map(span));
};

test("a field under the keyboard is lifted just above it, one in sight stays", () => {
  expect(lifted(300, [600, 40])).toBe(152);
  expect(lifted(300, [300, 40])).toBe(0);
});

test("without a keyboard a field scrolled out of sight does not take the app along", () => {
  expect(lifted(0, [1000, 40])).toBe(0);
});

test("a field scrolled away under the keyboard lifts the app by no more than the keyboard", () => {
  expect(lifted(300, [1000, 40])).toBe(300);
});

test("a description next to the field is lifted into sight with it", () => {
  expect(lifted(300, [600, 40], [640, 40])).toBe(192);
});

test("a description too far from the field to show both does not leave the field covered", () => {
  expect(lifted(300, [600, 40], [0, 40])).toBe(152);
});

test("a field taller than what the keyboard leaves is not lifted", () => {
  expect(lifted(300, [100, 600])).toBe(0);
});

test("a window Safari has already moved up counts as it is seen", () => {
  expect(
    liftAbove({ top: 200, bottom: 700 }, 100, { top: 600, bottom: 640 }),
  ).toBe(0);
  expect(
    liftAbove({ top: 200, bottom: 700 }, 100, { top: 700, bottom: 740 }),
  ).toBe(52);
});

test("a field that its own scroller cuts off is lifted no further than that scroller", () => {
  const seen = { top: 0, bottom: 500 };
  const field = { top: 700, bottom: 740 };
  const lift = (end: number) => liftAbove(seen, 300, field, [], end);
  expect([400, 500, 560, 800].map(lift)).toEqual([0, 0, 60, 252]);
});

const viewport = { scale: 1, offsetTop: 0, height: 300 };
/** All that lies lower is under the keyboard. */
const showKeyboard = () =>
  vi
    .spyOn(window, "visualViewport", "get")
    .mockReturnValue(
      Object.assign(new EventTarget(), viewport) as VisualViewport,
    );

const frame = () => new Promise(requestAnimationFrame);

/** A popup that ends where the keyboard begins and scrolls, its field far below */
function openPopup() {
  const popup = document.body.appendChild(document.createElement("div"));
  popup.popover = "manual";
  popup.style.cssText = `inset: 100px 0 auto; height: 200px; padding: 0; border: 0`;
  popup.innerHTML = `
    <div data-popup-scroller style="height: 200px; overflow-y: auto">
      <input style="display: block; margin: 300px 0; height: 40px" />
    </div>`;
  popup.showPopover();
  onTestFinished(() => popup.remove());
  onTestFinished(keepFieldsAboveKeyboard());
  const field = popup.querySelector("input")!;
  return { popup, field, scroller: popup.firstElementChild! };
}

test("a popup on the keyboard stays there while its field is scrolled out of sight", async () => {
  showKeyboard();
  const { popup, field, scroller } = openPopup();
  const lifted: string[] = [];
  field.focus();
  for (const top of [300, 150, 0]) {
    scroller.scrollTop = top;
    for (let i = 0; i < 3; i++) await frame();
    lifted.push(popup.style.getPropertyValue("--lifted"));
  }
  expect(lifted).toEqual(["", "", ""]);
});

test("a popup is lifted from where it comes to rest, not from where it is on its way in", async () => {
  showKeyboard();
  const { popup, field } = openPopup();
  const lifted = new Set<string>();
  popup.style.translate = "0 200px";
  popup.getBoundingClientRect();
  popup.style.transition = "translate 200ms";
  popup.style.translate = "";
  field.focus();
  while (popup.getAnimations().length > 0) {
    lifted.add(popup.style.getPropertyValue("--lifted"));
    await frame();
  }
  for (let i = 0; i < 3; i++) await frame();
  lifted.add(popup.style.getPropertyValue("--lifted"));
  expect([...lifted]).toEqual([""]);
});

test("an error below a field's hint is lifted into sight with both", async () => {
  showKeyboard();
  const form = document.body.appendChild(document.createElement("form"));
  onTestFinished(() => form.remove());
  form.style.cssText = "position: absolute; top: 250px";
  form.innerHTML = `
    <input aria-describedby="hint error" style="display: block" />
    <p id="hint">Of the course.</p>
    <p id="error">No web address.</p>`;
  onTestFinished(keepFieldsAboveKeyboard());
  form.querySelector("input")!.focus();
  const bottom = () =>
    form.querySelector("#error")!.getBoundingClientRect().bottom;
  await expect.poll(bottom).toBeLessThan(viewport.height);
});

test("a drawer that stands above the keyboard follows the finger from there", async () => {
  showKeyboard();
  const drawer = document.body.appendChild(document.createElement("div"));
  onTestFinished(() => drawer.remove());
  drawer.popover = "manual";
  drawer.style.cssText =
    "inset: 200px 0 auto; height: 200px; padding: 0; border: 0";
  // The keyboard begins at 300.
  drawer.innerHTML = `<p>New item</p><input style="margin-top: 80px" />`;
  drawer.showPopover();
  swipeAway(drawer, { may: () => true, leave: () => false });
  onTestFinished(keepFieldsAboveKeyboard());
  drawer.querySelector("input")!.focus();
  const top = () => drawer.getBoundingClientRect().top;
  await expect.poll(top).toBeLessThan(200);
  const lifted = top();
  const touch = (type: string, y: number) =>
    drawer.firstElementChild!.dispatchEvent(
      Object.assign(new Event(type, { bubbles: true }), {
        touches: [{ clientX: 100, clientY: y }],
      }),
    );
  touch("touchstart", 150);
  touch("touchmove", 160);
  expect(top()).toBeCloseTo(lifted + 10, 0);
});
