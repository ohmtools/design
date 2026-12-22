import assert from "node:assert/strict";
import { test } from "node:test";
import { focusAlong, goesBack, pathOf } from "../shadcn/src/lib/ohmtools/page-focus.ts";

const document = { body: {}, activeElement: null };

function element(name, { inside, control = false } = {}) {
  const self = {
    name,
    children: [],
    parentElement: inside ?? null,
    isConnected: true,
    ownerDocument: document,
    contains: (other) => other === self || self.children.some((child) => child.contains(other)),
    querySelectorAll: () =>
      self.children.flatMap((child) => [
        ...(child.control ? [child] : []),
        ...child.querySelectorAll(),
      ]),
    control,
    focus: () => {
      if (self.control && self.isConnected) document.activeElement = self;
    },
  };
  inside?.children.push(self);
  return self;
}

const remove = (one) => {
  one.isConnected = false;
  one.parentElement.children.splice(one.parentElement.children.indexOf(one), 1);
};

const page = element("page");
const field = element("field", { inside: page, control: true });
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
  assert.ok(goesBack(press(), page));
  assert.ok(goesBack(press({ target: page }), page));
  assert.ok(goesBack(press({ target: document.body }), page));
  assert.ok(!goesBack(press({ key: "Enter", keyCode: 13 }), page));
});

test("Esc in a popup or a page over this one is not for this one", () => {
  assert.ok(!goesBack(press({ target: element("popup") }), page));
});

test("Esc that a field has used to restore its value does not also leave the page", () => {
  assert.ok(!goesBack(press({ defaultPrevented: true }), page));
});

test("Esc that ends a composition does not leave the page, nor in Safari, which only keeps the key code", () => {
  assert.ok(!goesBack(press({ isComposing: true }), page));
  assert.ok(!goesBack(press({ keyCode: 229 }), page));
});

test("holding Esc goes back one level, not all of them", () => {
  assert.ok(!goesBack(press({ repeat: true }), page));
});

test("the focus returns to the opener, or when it is gone to the nearest control left around it", () => {
  const shell = element("shell");
  const header = element("header", { inside: shell });
  element("tab", { inside: header, control: true });
  const actions = element("actions", { inside: header });
  element("menu", { inside: actions, control: true });
  const chip = element("chip", { inside: actions, control: true });
  const icon = element("icon", { inside: chip });
  const path = pathOf(icon, shell);
  assert.deepEqual(
    path.map((one) => one.name),
    ["icon", "chip", "actions", "header", "shell"],
  );

  focusAlong(path);
  assert.equal(document.activeElement.name, "chip");
  remove(chip);
  focusAlong(path);
  assert.equal(document.activeElement.name, "menu");
  remove(actions);
  focusAlong(path);
  assert.equal(document.activeElement.name, "tab");
});
