import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

const hooks = `
  const kept = new Map();
  let slots;
  let at = 0;
  const slot = (first) => {
    const i = at++;
    if (!(i in slots)) slots[i] = first();
    return [slots, i];
  };
  export const render = (component) => {
    if (!kept.has(component)) kept.set(component, []);
    slots = kept.get(component);
    at = 0;
    return component();
  };
  export const useState = (initial) => {
    const [own, i] = slot(() => (typeof initial === "function" ? initial() : initial));
    return [own[i], (next) => (own[i] = typeof next === "function" ? next(own[i]) : next)];
  };
  export const useRef = (current) => {
    const [own, i] = slot(() => ({ current }));
    return own[i];
  };
  export const useLayoutEffect = (run, deps) => {
    const [own, i] = slot(() => undefined);
    if (own[i]?.every((one, n) => one === deps[n])) return;
    own[i] = deps;
    run();
  };
  export const useSyncExternalStore = (_, snapshot) => snapshot();
  export const flushSync = (run) => run();
`;
const react = `data:text/javascript,${encodeURIComponent(hooks)}`;
const src = new URL("../shadcn/src/", import.meta.url);
registerHooks({
  resolve(name, context, next) {
    if (name === "react" || name === "react-dom") return { url: react, shortCircuit: true };
    return next(name.startsWith("@/") ? new URL(`${name.slice(2)}.ts`, src).href : name, context);
  },
});
const { render } = await import(react);
const { useArea, usePanels } = await import("../shadcn/src/lib/ohmtools/open-state.ts");

let wide = true;
globalThis.matchMedia = (query) => ({ matches: query.includes("reduce") ? false : wide });
globalThis.document = {};
globalThis.MutationObserver = class {
  observe() {}
  disconnect() {}
};

// Takes its shots later, as the browser does. `use` renders after the handler and after each update.
const animated = async (run, use = () => {}) => {
  const kinds = [];
  const documentElement = { dataset: {} };
  globalThis.document = {
    documentElement,
    visibilityState: "visible",
    startViewTransition: (update) => {
      kinds.push(documentElement.dataset.transition);
      const ready = Promise.resolve().then(() => (update(), render(use)));
      return { ready, finished: ready };
    },
  };
  run();
  render(use);
  await new Promise((done) => setTimeout(done));
  globalThis.document = {};
  return kinds;
};

test("on an iPad turned since the last render the settings open with their list, not the section seen last", () => {
  render(useArea).showSection("about");
  render(useArea).hide();
  const area = render(useArea);
  wide = false;
  area.show({ motion: false });
  assert.equal(render(useArea).section, undefined);
});

for (const max of [1, 2]) {
  const use = () => usePanels({ max });
  const both = max === 2 ? ["notes", "map"] : ["map"];
  const cases = {
    "two panels opened at once": [both, ({ show }) => (show("notes"), show("map"))],
    "a panel opened and closed at once": [[], ({ show, hide }) => (show("notes"), hide("notes"))],
    "a panel toggled twice at once": [[], ({ toggle }) => (toggle("notes"), toggle("notes"))],
    "a panel closed at once without motion": [
      [],
      ({ show, hide }) => (show("notes"), hide("notes", { motion: false })),
    ],
    "a panel opened without motion and closed at once": [
      [],
      ({ show, hide }) => (show("notes", { motion: false }), hide("notes")),
    ],
    "a panel that takes the place of one closed without motion": [
      ["map"],
      ({ show, hide }) => (
        show("notes", { motion: false }),
        hide("notes", { motion: false }),
        show("map")
      ),
    ],
  };
  for (const [name, [open, run]] of Object.entries(cases)) {
    test(`${name} count one after the other, up to ${max} open`, async () => {
      for (const play of [(run) => run(), animated]) {
        wide = true;
        render(use).hideAll();
        await play(() => run(render(use)), use);
        assert.deepEqual(render(use).open, open);
      }
    });
  }
}

test("each of two changes at once moves its own way on a phone", async () => {
  render(usePanels).hideAll();
  wide = false;
  const kinds = await animated(() => {
    const { show, hide } = render(usePanels);
    show("notes");
    hide("notes");
  });
  assert.deepEqual(kinds, ["forward", "back"]);
});

test("a panel asked for twice at once still moves in", async () => {
  wide = true;
  render(usePanels).hideAll();
  await animated(() => {
    const { show } = render(usePanels);
    show("notes");
    show("notes");
    assert.deepEqual(render(usePanels).open, [], "not before the browser has its shot");
  });
  assert.deepEqual(render(usePanels).open, ["notes"]);
});

test("settings opened and closed at once stay closed", async () => {
  wide = false;
  render(useArea).hide();
  await animated(() => {
    const { show, hide } = render(useArea);
    show();
    hide();
  });
  assert.equal(render(useArea).open, false);
});

test("a panel opened by what another one changes along with it stays", async () => {
  wide = false;
  render(usePanels).hideAll();
  await animated(() => {
    const { show } = render(usePanels);
    show("notes", { also: () => show("map") });
  }, usePanels);
  assert.deepEqual(render(usePanels).open, ["map"]);
});

test("settings opened without motion go to the section asked for at once", async () => {
  wide = false;
  render(useArea).hide();
  await animated(() => {
    const { show, showSection } = render(useArea);
    show({ motion: false });
    showSection("about");
  }, useArea);
  assert.equal(render(useArea).section, "about");
});

test("a panel dropped as the window got narrower stays closed when another one opens", () => {
  const two = () => usePanels({ max: 2 });
  wide = true;
  render(two).hideAll();
  render(two).show("notes");
  render(two).show("map");
  wide = false;
  assert.deepEqual(render(two).open, ["map"]);
  render(two);
  wide = true;
  render(two).show("ruler", { motion: false });
  assert.deepEqual(render(two).open, ["map", "ruler"]);
});

test("of two panels opened at once the newer one is built after the older one, so it stands on the right", () => {
  wide = true;
  const shown = (use) => ["notes", "map"].filter(render(use).isOpen);
  const initial = () => usePanels({ max: 2, initial: ["map", "notes"] });
  assert.deepEqual(shown(initial), ["map"]);
  assert.deepEqual(shown(initial), ["map"], "the sidebar comes with the second render");
  assert.deepEqual(shown(initial), ["notes", "map"]);
  render(initial).hideAll({ motion: false });
  shown(initial);
  const { show } = render(initial);
  show("map", { motion: false });
  show("notes", { motion: false });
  assert.deepEqual(shown(initial), ["map"]);
  assert.deepEqual(shown(initial), ["notes", "map"]);
});

test("a panel opened beside one that stands is there at once, and none that stands goes for a moment", () => {
  wide = true;
  const use = () => usePanels({ max: 2 });
  render(use);
  render(use).show("map", { motion: false });
  assert.equal(render(use).isOpen("map"), true);
  render(use).show("notes", { motion: false });
  assert.equal(render(use).isOpen("notes"), true);
  const { hide, show } = render(use);
  hide("map", { motion: false });
  show("ruler", { motion: false });
  assert.equal(render(use).isOpen("notes"), true);
});

test("a panel closed and opened again in one handler moves to the right of the one that stood beside it", () => {
  wide = true;
  const use = () => usePanels({ max: 2 });
  const shown = () => ["notes", "map"].filter(render(use).isOpen);
  render(use).hideAll({ motion: false });
  render(use).show("map", { motion: false });
  shown();
  render(use).show("notes", { motion: false });
  assert.deepEqual(shown(), ["notes", "map"]);
  const { hideAll, show } = render(use);
  hideAll({ motion: false });
  show("notes", { motion: false });
  show("map", { motion: false });
  assert.deepEqual(shown(), ["notes"]);
  assert.deepEqual(shown(), ["notes", "map"]);
  assert.deepEqual(render(use).open, ["notes", "map"]);
});
