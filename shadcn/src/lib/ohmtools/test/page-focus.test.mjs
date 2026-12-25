import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import {
  bringIntoSight,
  coverPages,
  focusAfter,
  focusedOrHidden,
  focusInSight,
  focusLastIn,
  focusTakenAway,
  focusTrail,
  focusTrailSince,
  focusWentAway,
  followFocus,
  goesBack,
  onePopupPerEsc,
  pressedUnfocused,
  returnFocus,
  takeFocus,
  unlessFocused,
} from "../page-focus.ts";

const listeners = {};
const body = {};
let open = [];
let rebuilt = {};
globalThis.document = {
  body,
  activeElement: body,
  querySelectorAll: (selector) =>
    open.filter(({ role = "dialog" }) => selector.includes(`[role=${role}]`)),
  querySelector: (selector) => rebuilt[selector] ?? null,
  addEventListener: (type, listener) => (listeners[type] = listener),
};
let changes = [];
globalThis.MutationObserver = class {
  observe() {}
  disconnect() {}
  takeRecords() {
    return changes.splice(0);
  }
};
const release = (toggle) => {
  toggle.getAttribute = (name) => (name === "aria-pressed" ? "false" : null);
  changes.push({ target: toggle, oldValue: "true" });
};
globalThis.Element = class {
  constructor({ typed = false } = {}) {
    this.typed = typed;
  }
  gone = false;
  isConnected = true;
  getAttribute() {
    return this.trigger ?? null;
  }
  closest(selector) {
    return selector === "[data-closed]" && !this.closing ? null : this;
  }
  matches(selector) {
    return this.typed && selector !== ":disabled";
  }
  querySelectorAll() {
    return this.inside ?? [];
  }
  focus(options) {
    if (this.gone) return;
    this.ring = options?.focusVisible ?? true;
    this.scrolledTo = !options?.preventScroll;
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
  followFocus({});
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

test("Base UI does not know a button Safari has pressed without focusing it, but does know a text its toolbar leaves the focus in", () => {
  const button = new Element();
  button.focus();
  assert.equal(pressedUnfocused(), false);
  document.activeElement = { contains: (one) => one === button };
  button.click();
  assert.equal(pressedUnfocused(), true);
  document.activeElement = { contains: () => false };
  assert.equal(pressedUnfocused(), false);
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

test("a sheet that comes back gives the focus to the button in it that opened the page, not to a field or to what lies outside", () => {
  const seen = { tabIndex: 0, getClientRects: () => [{}] };
  const [outside, first, opener] = [1, 2, 3].map(() =>
    Object.assign(new Element(), seen),
  );
  const field = Object.assign(new Element({ typed: true }), seen);
  const inside = [first, opener, field];
  const popup = { contains: (one) => inside.includes(one) };
  assert.equal(focusLastIn(popup, [field, outside]), false);
  assert.equal(document.activeElement, body);
  assert.equal(focusLastIn(popup, [first, opener, field, outside]), true);
  assert.equal(document.activeElement, opener);
  assert.equal(
    opener.scrolledTo,
    false,
    "the sheet stays where it was scrolled to",
  );
  let scrolled = 0;
  opener.getBoundingClientRect = () => ({ top: 600, bottom: 640 });
  opener.parentElement = {
    offsetHeight: 390,
    getBoundingClientRect: () => ({ top: 0, bottom: 390, height: 390 }),
    scrollBy: ({ top }) => (scrolled += top),
  };
  globalThis.getComputedStyle = () => ({ overflowY: "auto" });
  focusLastIn(popup, [opener]);
  assert.equal(scrolled, 0);
  focusLastIn(popup, [opener], true);
  assert.equal(scrolled, 250, "turned meanwhile it would stand out of sight");
});

test("a panel open since the page loaded has no opener: its button in the header, no longer pressed, gets the focus", () => {
  const seen = { tabIndex: 0, getClientRects: () => [{}] };
  const [toggle, opener] = [1, 2].map(() => Object.assign(new Element(), seen));
  release(toggle);
  assert.equal(closePage([]), toggle);
  document.activeElement = body;
  release(toggle);
  assert.equal(focusAfter({ turned: false, focusBefore: [] })(), toggle);
  assert.equal(closePage([opener]), opener, "what opened it goes first");
  document.activeElement = body;
  release(toggle);
  focusAfter({ turned: false, focusBefore: [] })();
  const item = Object.assign(new Element(), { closing: true });
  item.focus();
  item.gone = true;
  assert.equal(
    closePage([item]),
    toggle,
    "a popup in it that closes along gives it back first",
  );
  toggle.gone = true;
  toggle.getClientRects = () => [];
});

test("the button of a panel closed before something else was used gets nothing: Enter would open the panel again", () => {
  const [toggle, later] = [1, 2].map(() => new Element());
  release(toggle);
  assert.equal(closePage([]), toggle);
  later.focus();
  later.gone = true;
  assert.equal(closePage([later]), body);
});

test("a panel that shows another content still knows what opened it, however much was focused in the one that goes", () => {
  const [opener, before] = [1, 2].map(() => new Element());
  for (const one of [before, opener]) one.focus();
  const opened = focusTrail();
  const inside = Array.from({ length: 9 }, () => new Element());
  for (const one of inside) one.focus();
  const since = focusTrailSince(opened);
  for (const one of inside)
    Object.assign(one, { gone: true, isConnected: false });
  assert.equal(closePage(since), opener);
  const later = Array.from({ length: 20 }).reduce(focusTrailSince, since);
  assert.ok(
    later.length <= since.length,
    "the list does not grow with every switch",
  );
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

// None is marked by Base UI.
const queried = (controls) => (selector) =>
  selector.includes("data-tabindex") ? [] : controls;

const shown = (one, rects = [{}]) =>
  Object.assign(one, { getClientRects: () => rects, tabIndex: 0 });

test("after a turn of the phone the sheet, too, gives the focus to what opened the page", () => {
  const opener = shown(new Element());
  const [field, gone] = [
    shown(new Element({ typed: true })),
    shown(new Element(), []),
  ];
  const focusBefore = [opener, field, gone];
  open = [];
  assert.equal(focusAfter({ turned: true, focusBefore })(), opener);
  // Base UI's own choice.
  assert.equal(focusAfter({ turned: false, focusBefore })(), true);
  assert.equal(
    focusAfter({ turned: false, hidden: true, focusBefore })(),
    opener,
  );
  assert.equal(focusAfter({ turned: true, focusBefore: [gone] })(), true);
  const turning = () => true;
  assert.equal(
    focusAfter({ turned: true, turning, focusBefore })(),
    false,
    "it is not closing",
  );
});

test("after a touch the focus goes there without the ring Base UI would show, closed by a key it is left to Base UI", () => {
  const opener = shown(new Element());
  listeners.pointerdown({ pointerType: "touch" });
  const closed = focusAfter({ turned: true, focusBefore: [opener] });
  assert.equal(closed("keyboard"), opener);
  assert.equal(document.activeElement, body);
  assert.equal(closed("touch"), false);
  assert.equal(document.activeElement, opener);
  assert.equal(opener.ring, false);
});

test("after a turn a question gives the focus to the dialog under it, not to a button behind", () => {
  const behind = shown(new Element());
  const controls = [shown(new Element({ typed: true })), shown(new Element())];
  const dialog = {
    contains: (one) => controls.includes(one),
    querySelectorAll: queried(controls),
    focus: () => {},
  };
  open = [dialog];
  assert.equal(
    focusAfter({ turned: true, focusBefore: [behind] })(),
    controls[1],
  );
  controls.length = 0;
  assert.equal(focusAfter({ turned: true, focusBefore: [behind] })(), dialog);
});

test("after a turn, too, what the app has focused meanwhile keeps the focus", () => {
  open = [];
  const chosen = new Element();
  chosen.closest = () => null;
  document.activeElement = chosen;
  assert.equal(
    focusAfter({ turned: true, focusBefore: [shown(new Element())] })(),
    false,
  );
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

const numbered = (opening) => {
  const attributes = { "data-opening": String(opening) };
  return {
    inert: false,
    getAttribute: (name) => attributes[name] ?? null,
    toggleAttribute(name, on) {
      this.covered = on;
    },
  };
};

test("the settings opened from a panel cover it, in whatever order a turned phone has put them", () => {
  const [settings, panel, dialog] = [numbered(2), numbered(1), page("dialog")];
  assert.equal(coverPages({ children: [settings, panel] }), settings);
  assert.deepEqual(
    [settings, panel].map((one) => [one.inert, one.covered]),
    [
      [false, false],
      [true, true],
    ],
  );
  // The dialog slides in over the settings, not over nothing.
  coverPages({ children: [settings, panel, dialog] });
  assert.deepEqual(
    [settings, panel].map((one) => [one.inert, one.covered]),
    [
      [true, false],
      [true, true],
    ],
  );
  assert.equal(coverPages({ children: [panel] }), panel);
  assert.deepEqual([panel.inert, panel.covered], [false, false]);
});

const field = {};
const under = {
  ownerDocument: { body },
  contains: (one) => one === field,
  closest: () => null,
};
const press = (change) => ({
  key: "Escape",
  repeat: false,
  defaultPrevented: false,
  isComposing: false,
  keyCode: 27,
  target: field,
  ...change,
});

test("Esc goes back from anywhere on the page, also when nothing has the focus", () => {
  assert.ok(goesBack(press(), under));
  assert.ok(goesBack(press({ target: body }), under));
  assert.ok(!goesBack(press({ key: "Enter", keyCode: 13 }), under));
});

test("Esc in a popup or with a page over this one is not for this one", () => {
  assert.ok(!goesBack(press({ target: {} }), under));
  assert.ok(
    !goesBack(press({ target: body }), { ...under, closest: () => ({}) }),
  );
});

test("Esc that a field has used to restore its value does not also leave the page", () => {
  assert.ok(!goesBack(press({ defaultPrevented: true }), under));
});

test("Esc that ends a composition does not leave the page, nor in Safari, which only keeps the key code", () => {
  assert.ok(!goesBack(press({ isComposing: true }), under));
  assert.ok(!goesBack(press({ keyCode: 229 }), under));
});

test("holding Esc goes back one level, not all of them", () => {
  assert.ok(!goesBack(press({ repeat: true }), under));
});

test("Esc held to leave a question does not close the dialog under it, too", () => {
  const changes = [];
  let kept = 0;
  let prevented = 0;
  const change = onePopupPerEsc((open) => changes.push(open));
  const by = (event) => ({
    event: { preventDefault: () => prevented++, ...event },
    cancel: () => kept++,
  });
  change(false, by({ key: "Escape", repeat: true }));
  assert.deepEqual([changes, kept, prevented], [[], 1, 1]);
  change(false, by({ key: "Escape", repeat: false }));
  change(false, by({ type: "click" }));
  assert.deepEqual([changes, kept, prevented], [[false, false], 1, 1]);
});

const popupWith = (...controls) => ({
  getBoundingClientRect: () => ({ bottom: 600 }),
  querySelectorAll: () =>
    controls.map(
      ({ bottom, tabIndex = 0, disabled = false, shown = true }) => ({
        tabIndex,
        matches: () => disabled,
        getClientRects: () => (shown ? [{}] : []),
        getBoundingClientRect: () => ({ bottom }),
      }),
    ),
});

test("a long text opens at its beginning, its only button is out of sight", () => {
  const popup = popupWith({ bottom: 2000 }, { bottom: 40 });
  assert.equal(focusInSight(popup, "mouse"), popup);
});

test("a dialog's first field in sight gets the focus, but no phone's keyboard opens", () => {
  const popup = popupWith({ bottom: 200 }, { bottom: 2000 });
  assert.equal(focusInSight(popup, "keyboard"), true);
  assert.equal(focusInSight(popup, "touch"), popup);
});

test("a control that takes no focus does not count as in sight", () => {
  const out = [{ tabIndex: -1 }, { disabled: true }, { shown: false }];
  for (const control of out) {
    const popup = popupWith({ bottom: 10, ...control }, { bottom: 2000 });
    assert.equal(focusInSight(popup, "mouse"), popup);
  }
});

test("the focus went away only with the control used last, not when none was used", () => {
  const button = new Element();
  button.focus();
  assert.equal(focusWentAway(), false);
  document.activeElement = body;
  assert.equal(focusWentAway(), false);
  button.isConnected = false;
  assert.equal(focusWentAway(), true);
  new Element().focus();
  assert.equal(focusWentAway(), false);
});

test("after a turn a menu's trigger, built anew, gets the focus in place of the old one", () => {
  open = [];
  const [before, old, now] = [1, 2, 3].map(() => shown(new Element()));
  Object.assign(old, { trigger: "m1", isConnected: false, gone: true });
  rebuilt = { '[data-trigger="m1"]': now };
  assert.equal(focusAfter({ turned: true, focusBefore: [before, old] })(), now);
  assert.equal(closePage([before, old]), now);
  rebuilt = {};
  assert.equal(closePage([before, old]), before);
});

test("only a control that was hidden while it had the focus still counts as focused, not one left before", () => {
  const field = new Element({ typed: true });
  const blur = (rects) => {
    field.focus();
    field.getClientRects = () => Array(rects);
    document.activeElement = body;
    listeners.focusout({ target: field });
    return focusedOrHidden();
  };
  field.focus();
  assert.equal(focusedOrHidden(), field);
  assert.equal(blur(1), null);
  assert.equal(blur(0), field);
  // A button pressed after the field, which Safari does not focus.
  blur(1);
  const button = new Element();
  button.click();
  assert.equal(focusedOrHidden(), button);
});

test("what closes under an open question gives the focus to the question, not to what lies behind it", () => {
  const opener = shown(new Element());
  const cancel = shown(new Element());
  open = [
    {
      role: "alertdialog",
      contains: (one) => one === cancel,
      querySelectorAll: queried([cancel]),
    },
  ];
  assert.equal(focusAfter({ turned: true, focusBefore: [opener] })(), cancel);
  open = [];
});

test("a trigger a turn builds anew had the focus until then, though Chromium says it was left, but not one left before", async () => {
  const trigger = new Element();
  trigger.getClientRects = () => [{}];
  trigger.focus();
  document.activeElement = body;
  listeners.focusout({ target: trigger });
  assert.equal(focusTakenAway(), null, "it is still there");
  trigger.isConnected = false;
  assert.equal(focusTakenAway(), trigger);
  await null;
  assert.equal(focusTakenAway(), null);
});

test("a field that focuses itself keeps the focus, whatever the popup would focus", () => {
  const field = new Element();
  const other = new Element();
  const popup = { current: { contains: (one) => one === field } };
  document.activeElement = field;
  assert.equal(unlessFocused(popup, { current: other })("keyboard"), false);
  document.activeElement = body;
  assert.equal(unlessFocused(popup, { current: other })("keyboard"), other);
  assert.equal(
    unlessFocused(popup, (openedBy) => openedBy === "touch")("touch"),
    true,
  );
  assert.equal(unlessFocused(popup, true)(""), true);
});

test("a press that began beside a list or a popover does not close the dialog under it, too", () => {
  const inPopup = (popup) =>
    Object.assign(new Element(), { closest: () => popup });
  let open = true;
  const change = onePopupPerEsc((next) => (open = next));
  const click = (popup) => {
    const details = {
      reason: "outside-press",
      event: { target: inPopup(popup) },
      cancel: () => {},
    };
    change(false, details);
  };
  listeners.pointerdown({ target: inPopup("list"), pointerType: "mouse" });
  click("dialog");
  assert.equal(open, true);
  listeners.pointerdown({ target: inPopup("dialog"), pointerType: "mouse" });
  click("dialog");
  assert.equal(open, false);
});

test("a sidebar takes over the focus the page or the sheet had, but none that is elsewhere", async () => {
  const sidebar = Object.assign(new Element(), {
    contains: (one) => one === sidebar,
    addEventListener: () => {},
  });
  const opener = new Element();
  const inDialog = new Element();
  document.activeElement = inDialog;
  takeFocus(sidebar);
  assert.equal(document.activeElement, inDialog);
  document.activeElement = body;
  takeFocus(sidebar);
  document.activeElement = opener;
  await null;
  assert.equal(document.activeElement, sidebar);
});

test("a trigger out of sight after a turn is scrolled to in its own scroller, the page around stays", () => {
  const box = (top, bottom) => ({ top, bottom, height: bottom - top });
  const around = (
    parentElement,
    overflowY,
    rect,
    offsetHeight = rect.height,
  ) => ({
    parentElement,
    overflowY,
    offsetHeight,
    by: 0,
    getBoundingClientRect: () => rect,
    scrollBy({ top }) {
      this.by += top;
    },
  });
  globalThis.getComputedStyle = ({ overflowY }) => ({ overflowY });
  const shell = around(document.body, "hidden", box(0, 390));
  const scroller = around(shell, "auto", box(50, 390));
  const trigger = (rect, parent = scroller) => ({
    parentElement: parent,
    getBoundingClientRect: () => rect,
  });
  bringIntoSight(trigger(box(600, 640)));
  assert.deepEqual([scroller.by, shell.by], [250, 0]);
  bringIntoSight(trigger(box(100, 140)));
  assert.equal(scroller.by, 250, "in sight already");
  bringIntoSight(trigger(box(20, 60)));
  assert.equal(scroller.by, 220);
  const comingIn = around(shell, "auto", box(0, 95), 100);
  bringIntoSight(trigger(box(180, 190), comingIn));
  assert.equal(
    Math.round(comingIn.by),
    100,
    "of a dialog that is still a little smaller",
  );
});

test("Tab reaches what stands in a popover again as the focus comes back from a question that is gone", () => {
  // As Base UI marks them: `data-tabindex` is what they had, the popup's own is its last.
  const taken = (before) => {
    const attributes = { tabindex: "-1", "data-tabindex": before };
    return {
      attributes,
      getAttribute: (name) => attributes[name] ?? null,
      setAttribute: (name, value) => (attributes[name] = value),
      removeAttribute: (name) => delete attributes[name],
    };
  };
  const controls = [taken(""), taken("0"), taken("-1")];
  const popup = Object.assign(new Element(), { inside: controls });
  const opener = Object.assign(new Element(), { closest: () => popup });
  opener.focus();
  const left = controls.map((one) => one.attributes);
  assert.deepEqual(left, [
    {},
    { tabindex: "0" },
    { tabindex: "-1", "data-tabindex": "-1" },
  ]);
});

test("a field that focused itself is gone with the popup: what opened it gets the focus, unless Base UI or the app has given it on", async () => {
  open = [];
  const opener = shown(new Element());
  const focusBefore = [opener, shown(new Element({ typed: true }))];
  const close = async (meanwhile) => {
    document.activeElement = body;
    assert.equal(focusAfter({ turned: false, focusBefore })(), true);
    // Base UI's turn, right after.
    queueMicrotask(() => meanwhile?.focus());
    await new Promise((done) => setTimeout(done));
    return document.activeElement;
  };
  listeners.pointerdown({ pointerType: "touch" });
  assert.equal(await close(), opener);
  assert.equal(opener.ring, false);
  const field = new Element({ typed: true });
  assert.equal(await close(field), field);
});

test("an entry deleted by its own menu gives the focus to the control used last in the dialog, else to the dialog, not to what lies behind", async () => {
  const behind = shown(new Element());
  const field = shown(new Element({ typed: true }));
  const [used, first] = [shown(new Element()), shown(new Element())];
  const deleted = Object.assign(shown(new Element(), []), {
    isConnected: false,
    gone: true,
  });
  const dialog = Object.assign(new Element(), {
    inside: [first, used, field],
    contains: (one) => dialog.inside.includes(one),
    querySelectorAll: queried([first, used, field]),
  });
  open = [dialog];
  const close = async (focusBefore, meanwhile) => {
    document.activeElement = body;
    // Base UI, left to itself, would choose what lies behind.
    assert.equal(focusAfter({ turned: false, focusBefore })(), false);
    meanwhile?.focus();
    await new Promise((done) => setTimeout(done));
    return document.activeElement;
  };
  assert.equal(await close([behind, used, field, deleted]), used);
  assert.equal(await close([behind, field, deleted]), dialog);
  assert.equal(
    await close([behind, used, deleted], first),
    first,
    "the app's choice",
  );
  open = [];
  assert.equal(await close([behind, field, deleted]), behind);
});

test("after a turn, too, a list that goes with its field in the same moment leaves the focus to the dialog under it", async () => {
  const used = shown(new Element());
  const popup = (controls) => ({
    contains: (one) => controls.includes(one),
    querySelectorAll: queried(controls),
  });
  // Not marked as closed yet.
  const own = Object.assign(shown(new Element()), { gone: true });
  open = [popup([used]), popup([own])];
  focusAfter({ turned: true, focusBefore: [used] })();
  open.pop();
  await new Promise((done) => setTimeout(done));
  assert.equal(document.activeElement, used);
  open = [];
});

test("Esc with the focus nowhere goes to the popup on top alone, or a popover would close the dialog under it, too", () => {
  globalThis.KeyboardEvent = class {
    constructor(type, { key, repeat }) {
      Object.assign(this, { type, key, repeat });
    }
  };
  const popup = ({ closed = false, rects = [{}], uses = true } = {}) => ({
    got: [],
    closest: () => (closed ? {} : null),
    getClientRects: () => rects,
    dispatchEvent(event) {
      this.got.push(event);
      return !uses;
    },
  });
  const pressEsc = (popups, target = body) => {
    open = popups;
    const done = { stopped: false, prevented: false };
    listeners.keydown({
      type: "keydown",
      key: "Escape",
      repeat: true,
      target,
      stopImmediatePropagation: () => (done.stopped = true),
      preventDefault: () => (done.prevented = true),
    });
    open = [];
    return done;
  };
  const [dialog, popover] = [popup(), popup()];
  const [closing, keptList] = [popup({ closed: true }), popup({ rects: [] })];
  const done = pressEsc([dialog, popover, closing, keptList]);
  assert.deepEqual(done, { stopped: true, prevented: true });
  assert.deepEqual(
    [dialog, popover, closing, keptList].map(({ got }) => got.length),
    [0, 1, 0, 0],
  );
  assert.equal(popover.got[0].repeat, true, "held, it still closes one only");
  assert.deepEqual(pressEsc([popup({ uses: false })]), {
    stopped: true,
    prevented: false,
  });
  const untouched = { stopped: false, prevented: false };
  assert.deepEqual(
    pressEsc([dialog], new Element()),
    untouched,
    "the popup has the focus",
  );
  assert.deepEqual(pressEsc([]), untouched, "a page takes it itself");
});
