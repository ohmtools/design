import assert from "node:assert/strict";
import { test } from "node:test";
import {
  bottomBar,
  phoneDrawer,
  publishBarHeight,
} from "../bottom-bar-height.ts";

let published;
globalThis.document = {
  documentElement: {
    style: { setProperty: (_, value) => (published = value) },
  },
};
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
};

let changed;
globalThis.MutationObserver = class {
  constructor(callback) {
    changed = callback;
  }
  observe() {}
  disconnect() {}
};
globalThis.getComputedStyle = ({ bottom }) => ({ bottom });

const bar = (offsetHeight) => ({
  offsetHeight,
  covered: false,
  closest(selector) {
    return selector === "[inert]" && this.covered ? this : null;
  },
});

test("a toast stands on the bars in sight, not on the one a page covers", () => {
  const shell = bar(165);
  const page = bar(69);
  const stopShell = bottomBar(shell);
  assert.equal(published, "165px");
  const stopPage = bottomBar(page);
  shell.covered = true;
  publishBarHeight();
  assert.equal(published, "69px");
  shell.covered = false;
  stopPage();
  assert.equal(published, "165px");
  stopShell();
  assert.equal(published, "0px");
});

test("a toast stands on the higher of the bar and an open drawer, not on one that closes", () => {
  const stopBar = bottomBar(bar(100));
  const drawer = {
    offsetHeight: 80,
    bottom: "0px",
    closest(selector) {
      return selector.includes("[data-closed]") && this.closed ? this : null;
    },
  };
  const stopDrawer = phoneDrawer(drawer);
  assert.equal(published, "100px");
  drawer.bottom = "300px";
  changed();
  assert.equal(published, "380px");
  drawer.closed = true;
  changed();
  assert.equal(published, "100px");
  stopDrawer();
  stopBar();
});
