import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { focusTrail, followFocus, returnFocus } from "../shadcn/src/lib/ohmtools/focus-trail.ts";

const listeners = {};
const body = {};
globalThis.document = {
  body,
  activeElement: body,
  addEventListener: (type, listener) => (listeners[type] = listener),
};
globalThis.Element = class {
  constructor({ typed = false } = {}) {
    this.typed = typed;
  }
  gone = false;
  closest() {
    return this;
  }
  matches() {
    return this.typed;
  }
  focus() {
    if (this.gone) return;
    document.activeElement = this;
    listeners.focusin({ target: this });
  }
  click() {
    listeners.click({ target: this });
  }
};

function closePage(before) {
  document.activeElement = body;
  returnFocus(before);
  return document.activeElement;
}

beforeEach(() => {
  followFocus();
  document.activeElement = body;
});

test("the focus returns to what opened the page", () => {
  const opener = new Element();
  opener.focus();
  const before = focusTrail();
  new Element().focus();
  assert.equal(closePage(before), opener);
});

test("a button counts that the browser does not focus on a press", () => {
  new Element().focus();
  const opener = new Element();
  opener.click();
  assert.equal(closePage(focusTrail()), opener);
});

test("a menu item that is gone leaves it to the menu's button", () => {
  const menu = new Element();
  menu.focus();
  const item = new Element();
  item.focus();
  item.gone = true;
  assert.equal(closePage(focusTrail()), menu);
});

test("no text field gets it, which would open the keyboard", () => {
  const button = new Element();
  button.focus();
  new Element({ typed: true }).focus();
  assert.equal(closePage(focusTrail()), button);
});

test("what the app has focused meanwhile keeps it", () => {
  const opener = new Element();
  opener.focus();
  const before = focusTrail();
  const chosen = new Element();
  chosen.focus();
  returnFocus(before);
  assert.equal(document.activeElement, chosen);
});
