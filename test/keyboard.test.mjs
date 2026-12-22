import assert from "node:assert/strict";
import { test } from "node:test";

const HEIGHT = 800;
const listeners = {};
let frame = () => {};

globalThis.HTMLElement = class {
  isContentEditable = true;
  constructor(top, { height = 40, describedBy = null } = {}) {
    Object.assign(this, { top, height, describedBy });
  }
  closest() {
    return null;
  }
  getAttribute() {
    return this.describedBy && "description";
  }
  getBoundingClientRect() {
    const top = this.top - lift();
    return { top, bottom: top + this.height, height: this.height };
  }
};
globalThis.HTMLTextAreaElement = class {};
globalThis.HTMLInputElement = class {};
globalThis.requestAnimationFrame = (callback) => (frame = callback);
globalThis.document = {
  activeElement: null,
  documentElement: { clientHeight: HEIGHT },
  body: { style: { translate: "" } },
  getElementById: () => document.activeElement.describedBy,
  addEventListener: (type, listener) => (listeners[type] = listener),
};
globalThis.window = {
  addEventListener() {},
  visualViewport: { scale: 1, offsetTop: 0, height: HEIGHT, addEventListener() {} },
};
const lift = () => Math.abs(/^0 (-?\d+)px$/.exec(document.body.style.translate)?.[1] ?? 0);

const { keepFieldsAboveKeyboard } = await import("../shadcn/src/lib/ohmtools/keyboard.ts");
keepFieldsAboveKeyboard();

function lifted({ field, keyboard, ...more }) {
  document.activeElement = new HTMLElement(field, more);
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

test("a description next to the field is lifted into sight with it", () => {
  const describedBy = new HTMLElement(640);
  assert.equal(lifted({ field: 600, keyboard: 300, describedBy }), 192);
});

test("a description too far from the field to show both does not leave the field covered", () => {
  const describedBy = new HTMLElement(0);
  assert.equal(lifted({ field: 600, keyboard: 300, describedBy }), 152);
});

test("a field taller than what the keyboard leaves is not lifted", () => {
  assert.equal(lifted({ field: 100, height: 600, keyboard: 300 }), 0);
});
