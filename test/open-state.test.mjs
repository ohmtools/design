import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

const hooks = `
  const states = [];
  let at = 0;
  export const render = (component) => ((at = 0), component());
  export const useState = (initial) => {
    const i = at++;
    if (!(i in states)) states[i] = initial;
    return [states[i], (next) => (states[i] = typeof next === "function" ? next(states[i]) : next)];
  };
  export const useSyncExternalStore = () => {};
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
const { useArea } = await import("../shadcn/src/lib/ohmtools/open-state.ts");

let wide = true;
globalThis.matchMedia = () => ({ matches: wide });
globalThis.document = {};

test("on an iPad turned since the last render the settings open with their list, not the section seen last", () => {
  render(useArea).showSection("about");
  render(useArea).hide();
  const area = render(useArea);
  wide = false;
  area.show({ motion: false });
  assert.equal(render(useArea).section, undefined);
});
