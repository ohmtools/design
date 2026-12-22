import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

registerHooks({
  resolve(name, context, next) {
    if (name !== "react-dom") return next(name, context);
    return {
      url: "data:text/javascript,export const flushSync = (run) => run();",
      shortCircuit: true,
    };
  },
});
const { transition } = await import("../shadcn/src/lib/ohmtools/motion.ts");

globalThis.matchMedia = () => ({ matches: false });
globalThis.Element = class {
  constructor(popup, matches = () => popup) {
    this.matches = matches;
  }
};

const comes = (node) => ({ type: "childList", addedNodes: [node] });
const changes = (target) => ({ type: "attributes", target, addedNodes: [] });

// What `kind` does as the page changes while it moves.
const during = async (kind, change) => {
  let seen = () => {};
  let watching = false;
  let ended = false;
  let finish;
  globalThis.MutationObserver = class {
    constructor(callback) {
      seen = callback;
    }
    observe = () => (watching = true);
    disconnect = () => (watching = false);
  };
  globalThis.document = {
    documentElement: { dataset: {} },
    visibilityState: "visible",
    startViewTransition: () => ({
      ready: Promise.resolve(),
      finished: new Promise((done) => (finish = done)),
      skipTransition: () => (ended = true),
    }),
  };
  transition(kind, () => {});
  if (watching) seen([change]);
  finish();
  await new Promise((done) => setTimeout(done));
  assert.equal(watching, false, "nothing is watched after the movement");
  return ended ? "ended" : "goes on";
};

for (const kind of ["panel", "view-next", "view-previous"]) {
  test(`a popup opened while "${kind}" moves ends it, or it would lie under what moves`, async () => {
    assert.equal(await during(kind, comes(new Element(true))), "ended");
    assert.equal(await during(kind, comes(new Element(false))), "goes on");
    assert.equal(await during(kind, comes({})), "goes on", "a text node");
  });
}

for (const kind of ["forward", "back"]) {
  test(`a page's movement "${kind}" goes on whatever opens`, async () => {
    assert.equal(await during(kind, comes(new Element(true))), "goes on");
  });
}

test("a select's list, in the page since it was first opened, ends the movement again, a closing dialog does not", async () => {
  const element = (slot, open) =>
    new Element(false, (selector) =>
      open ? selector.includes(`[data-slot=${slot}]`) : selector.endsWith("[role=dialog]"),
    );
  assert.equal(await during("panel", changes(element("select-content", true))), "ended");
  assert.equal(await during("panel", changes(element("dialog-content", false))), "goes on");
});
