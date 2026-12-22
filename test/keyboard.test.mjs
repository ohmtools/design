import assert from "node:assert/strict";
import { test } from "node:test";

const HEIGHT = 800;
const listeners = {};
let frame = () => {};

globalThis.HTMLElement = class {
  isContentEditable = true;
  constructor(top) {
    this.top = top;
  }
  closest() {
    return null;
  }
  getAttribute() {
    return null;
  }
  getBoundingClientRect() {
    const top = this.top - lift();
    return { top, bottom: top + 40, height: 40 };
  }
};
globalThis.HTMLTextAreaElement = class {};
globalThis.HTMLInputElement = class {};
globalThis.requestAnimationFrame = (callback) => (frame = callback);
globalThis.document = {
  activeElement: null,
  documentElement: { clientHeight: HEIGHT },
  body: { style: { translate: "" } },
  addEventListener: (type, listener) => (listeners[type] = listener),
};
globalThis.window = {
  addEventListener() {},
  visualViewport: { scale: 1, offsetTop: 0, height: HEIGHT, addEventListener() {} },
};
const lift = () => Math.abs(/^0 (-?\d+)px$/.exec(document.body.style.translate)?.[1] ?? 0);

const { keepFieldsAboveKeyboard } = await import("../shadcn/src/lib/ohmtools/keyboard.ts");
keepFieldsAboveKeyboard();

function lifted({ field, keyboard }) {
  document.activeElement = new HTMLElement(field);
  window.visualViewport.height = HEIGHT - keyboard;
  listeners.scroll();
  frame();
  return lift();
}

test("a field under the keyboard is lifted just above it, one in sight stays", () => {
  assert.equal(lifted({ field: 600, keyboard: 300 }), 152);
  assert.equal(lifted({ field: 300, keyboard: 300 }), 0);
});

test("without a keyboard a field scrolled out of sight does not take the app along", () => {
  assert.equal(lifted({ field: 1000, keyboard: 0 }), 0);
});

test("a field scrolled away under the keyboard lifts the app by no more than the keyboard", () => {
  assert.equal(lifted({ field: 1000, keyboard: 300 }), 300);
});
