import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { watchPresses } from "./double-press";

let stop: () => void;
let now = 0;
beforeEach(() => {
  vi.spyOn(performance, "now").mockImplementation(() => now);
  stop = watchPresses();
});
afterEach(() => {
  stop();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

/** An app with a sheet and a popup */
function createApp() {
  document.body.innerHTML = `
    <div>
      <button>Settings</button><button>Next</button>
      <div data-surface=""><button>Close</button><div data-surface=""><button>Row</button></div></div>
    </div>
    <div data-popup=""><button>Delete</button></div>`;
  const clicks: Record<string, number> = {};
  const [Settings, Next, Close, Row, Delete] =
    document.querySelectorAll("button");
  for (const button of [Settings, Next, Close, Row, Delete])
    button!.addEventListener("click", ({ target }) => {
      const name = (target as Element).textContent;
      clicks[name] = (clicks[name] ?? 0) + 1;
    });
  const popup = document.querySelector<HTMLElement>("[data-popup]")!;
  return { popup, clicks, Settings, Next, Close, Row, Delete };
}

async function press(
  target: Element | undefined,
  { after = 200, x = 50, y = 50, detail = 1 } = {},
) {
  now += after;
  const at = { bubbles: true, cancelable: true, clientX: x, clientY: y };
  target!.dispatchEvent(new PointerEvent("pointerdown", at));
  target!.dispatchEvent(new PointerEvent("pointerup", at));
  target!.dispatchEvent(new MouseEvent("click", { ...at, detail }));
  await new Promise((done) => setTimeout(done));
}

test("the second half of a double press does not count on what lay under what the first has closed", async () => {
  const { clicks, Delete, Settings, Close, Row } = createApp();
  await press(Delete);
  await press(Settings, { x: 53, y: 48 });
  await press(Close, { after: 600 });
  await press(Settings);
  await press(Row, { after: 600 });
  await press(Close);
  expect(clicks).toEqual({ Delete: 1, Close: 1, Row: 1 });
  await press(Settings, { after: 400 });
  expect(clicks["Settings"], "a new press").toBe(1);
});

test("nor on what it has opened, nor beside that, which is not `inert` at once", async () => {
  const { popup, clicks, Settings, Delete } = createApp();
  const beside = vi.fn();
  document.body.addEventListener(
    "click",
    ({ target }) => target === document.body && beside(),
  );
  await press(Settings);
  popup.dataset.open = "";
  await press(Delete, { after: 100 });
  await press(document.body, { after: 100 });
  await press(Settings, { after: 100 });
  expect(clicks).toEqual({ Settings: 1 });
  expect(beside).not.toHaveBeenCalled();
  await press(document.body, { after: 600 });
  delete popup.dataset.open;
  await press(document.body);
  expect(beside, "then it is beside what lay under it").toHaveBeenCalledOnce();
});

test("the time between the two begins as the app is done with the first", async () => {
  const { popup, clicks, Settings, Delete } = createApp();
  Settings!.addEventListener("click", () => {
    now += 700;
    popup.dataset.open = "";
  });
  await press(Settings);
  await press(Delete, { after: 400 });
  expect(clicks).toEqual({ Settings: 1 });
  await press(Delete, { after: 200 });
  expect(clicks).toEqual({ Settings: 1, Delete: 1 });
});

test("a press the app gets before it is done with the first is the second half, however late", async () => {
  const { popup, clicks, Settings, Delete } = createApp();
  Settings!.addEventListener("click", () => (popup.dataset.open = ""));
  void press(Settings);
  await press(Delete, { after: 700 });
  expect(clicks).toEqual({ Settings: 1 });
});

test("it counts on what stood there all along, somewhere else, later or by a key", async () => {
  const { popup, clicks, Next, Close } = createApp();
  popup.dataset.open = "";
  await press(Next);
  delete popup.dataset.open;
  for (let i = 0; i < 2; i++) await press(Next);
  expect(clicks, "the first press closes a popover beside it").toEqual({
    Next: 3,
  });
  await press(Close, { x: 90 });
  await press(Next, { x: 90, after: 600 });
  await press(Close, { x: 90, detail: 0 });
  expect(clicks).toEqual({ Next: 4, Close: 2 });
});

test("a held key goes on only where it went down", () => {
  const { Next, Delete } = createApp();
  const hold = (target: Element, { key = "Enter", repeat = true } = {}) =>
    target.dispatchEvent(
      new KeyboardEvent("keydown", {
        key,
        repeat,
        bubbles: true,
        cancelable: true,
      }),
    );
  expect(hold(Next!, { repeat: false })).toBe(true);
  expect(hold(Next!), "a stepper").toBe(true);
  expect(hold(Delete!), "what it has opened").toBe(false);
  expect(hold(Delete!, { key: "ArrowDown" }), "through a menu").toBe(true);
  expect(hold(Delete!, { repeat: false }), "a new press").toBe(true);
  expect(hold(Delete!)).toBe(true);
});
