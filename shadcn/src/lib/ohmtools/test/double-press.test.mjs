import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { watchPresses } from "../double-press.ts";

class Surface {
  constructor({ isPopup = true, isOpen = true } = {}) {
    Object.assign(this, { isPopup, isOpen });
  }
  // Asked for a popup, or for one that is open
  matches(selector) {
    return this.isPopup && (this.isOpen || !selector.includes("[data-open]"));
  }
}
globalThis.Element = class {
  constructor(surface = null) {
    this.surface = surface;
  }
  closest() {
    return this.surface;
  }
};
globalThis.KeyboardEvent = class {};

let popups;
globalThis.document = {
  querySelectorAll: () => popups.filter(({ isOpen }) => isOpen),
};
let listeners;
globalThis.window = {
  addEventListener: (type, listener) => (listeners[type] = listener),
};
let timers;
globalThis.setTimeout = (run) => timers.push(run);
let now = 0;
performance.now = () => now;

let stop;
beforeEach(() => {
  [popups, listeners, timers] = [[], {}, []];
  now += 10_000;
  stop = watchPresses();
});
afterEach(() => stop());

/** Whether the app gets the event */
function arrives(type, event) {
  let isStopped = false;
  listeners[type](
    Object.assign(event, {
      type,
      preventDefault() {},
      stopImmediatePropagation: () => (isStopped = true),
    }),
  );
  return !isStopped;
}

/** Whether the press counts; `act` is what the app does on it */
function press(
  target,
  { after = 200, x = 50, y = 50, detail = 1, act = () => {} } = {},
) {
  now += after;
  const event = () => ({ target, clientX: x, clientY: y, detail });
  const goesDown = detail > 0 && arrives("pointerdown", event());
  const counts = arrives("click", event());
  if (detail > 0) assert.equal(goesDown, counts, "all of it or nothing");
  if (counts) act();
  for (const timer of timers.splice(0)) timer();
  return counts;
}

/** Whether the app gets the key */
const key = (target, { name = "Enter", type = "keydown", repeat = false }) =>
  arrives(
    type,
    Object.assign(new KeyboardEvent(), { target, key: name, repeat }),
  );

function createApp() {
  const popup = new Surface();
  popups = [popup];
  const close = () => (popup.isOpen = false);
  return { page: new Element(), popup, create: new Element(popup), close };
}

test("the second half of a double press reaches neither the closing popup nor what lies under it", () => {
  const { page, create, close } = createApp();
  assert.ok(press(create, { act: close }));
  assert.ok(!press(create, { after: 60 }));
  assert.ok(!press(page, { x: 53, y: 48 }));
  assert.ok(press(page, { after: 300 }), "a new press");
});

test("nor what lay under a dialog shown as a page", () => {
  const { page } = createApp();
  popups = [];
  const save = new Element(new Surface({ isPopup: false }));
  assert.ok(press(save));
  assert.ok(!press(page));
});

test("nor what the first half has opened, nor its opener again", () => {
  const { page, popup, create } = createApp();
  popup.isOpen = false;
  assert.ok(press(page, { act: () => (popup.isOpen = true) }));
  assert.ok(!press(create, { after: 60 }));
  assert.ok(!press(page, { after: 100 }));
  assert.ok(press(page, { after: 400 }), "a new press");
});

test("nothing in a closing popup can be pressed, elsewhere in it, by a key or by the app", () => {
  const { create, close } = createApp();
  assert.ok(press(create, { act: close }));
  assert.ok(!press(create, { x: 90 }));
  assert.ok(!press(create, { detail: 0 }));
  assert.ok(!key(create, {}));
  assert.ok(key(create, { name: "Escape" }));
});

test("the time begins as the app is done with the first half", () => {
  const { page, popup, create } = createApp();
  popup.isOpen = false;
  const openSlowly = () => {
    now += 700;
    popup.isOpen = true;
  };
  assert.ok(press(page, { act: openSlowly }));
  assert.ok(!press(create, { after: 400 }));
  assert.ok(press(create));
});

test("a second press counts on what stays, somewhere else or by a key", () => {
  const { page, create, close } = createApp();
  for (let i = 0; i < 3; i++)
    assert.ok(press(create, { after: 60 }), "a question that stays open");
  assert.ok(press(page, { after: 600, act: close }));
  assert.ok(press(page, { after: 60 }), "the first closed a popover beside it");
  const save = new Element(new Surface({ isPopup: false }));
  assert.ok(press(save, { x: 90 }));
  assert.ok(press(page, { x: 90, detail: 0 }));
});

test("a held key goes on only where it went down", () => {
  const { page, create } = createApp();
  assert.ok(key(page, {}));
  assert.ok(key(page, { repeat: true }), "a stepper");
  assert.ok(!key(create, { repeat: true }), "what it has opened");
  assert.ok(!key(create, { type: "keypress" }));
  assert.ok(key(create, { name: "ArrowDown", repeat: true }), "in a menu");
  assert.ok(key(create, {}), "a new press");
  assert.ok(key(create, { type: "keypress" }));
});
