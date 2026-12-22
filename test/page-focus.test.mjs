import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import {
  coverPages,
  focusTrail,
  followFocus,
  returnFocus,
} from "../shadcn/src/lib/ohmtools/page-focus.ts";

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
  focus(options) {
    if (this.gone) return;
    this.ring = options?.focusVisible ?? true;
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
  listeners.pointerdown({ pointerType: "mouse" });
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

test("after a touch no ring shows, not even when the phone's keyboard was used", () => {
  const opener = new Element();
  opener.focus();
  listeners.pointerdown({ pointerType: "touch" });
  listeners.keydown({ key: "a" });
  closePage(focusTrail());
  assert.equal(opener.ring, false);
  listeners.keydown({ key: "Tab" });
  closePage(focusTrail());
  assert.equal(opener.ring, true);
});

const page = (role) => ({ inert: false, getAttribute: () => role });

test("of several pages only the dialog opened last is usable", () => {
  const [panel, first, second] = [page(null), page("dialog"), page("dialog")];
  assert.equal(coverPages({ children: [panel, first, second] }), second);
  assert.deepEqual(
    [panel, first, second].map((one) => one.inert),
    [true, true, false],
  );
  coverPages({ children: [panel, second] });
  assert.deepEqual([panel.inert, second.inert], [true, false]);
  coverPages({ children: [panel] });
  assert.equal(panel.inert, false);
});

test("a panel opened while a dialog is a page lies under it", () => {
  const [dialog, panel] = [page("dialog"), page(null)];
  assert.equal(coverPages({ children: [dialog, panel] }), dialog);
  assert.deepEqual([dialog.inert, panel.inert], [false, true]);
});
