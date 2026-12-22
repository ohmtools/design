import assert from "node:assert/strict";
import { test } from "node:test";
import { bottomBar, publishBarHeight } from "../shadcn/src/lib/ohmtools/bottom-bar-height.ts";

let published;
globalThis.document = {
  documentElement: { style: { setProperty: (_, value) => (published = value) } },
};
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
};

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
