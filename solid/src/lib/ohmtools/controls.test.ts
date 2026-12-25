import { afterEach, expect, test } from "vitest";
import { canHaveFocus, controlAt, controlsIn, opensKeyboard } from "./controls";

afterEach(() => document.body.replaceChildren());

function show(html: string) {
  document.body.innerHTML = html;
  return document.body;
}
const ids = (all: Element[]) => all.map(({ id }) => id);
const one = (html: string) => show(html).firstElementChild as HTMLElement;

test("the controls of a region are those that can be used, in their order", () => {
  const region = show(`
    <h2 tabindex="-1">Title</h2>
    <input id="hidden" type="hidden" />
    <input id="file" type="file" style="display: none" />
    <select id="disabled" disabled></select>
    <fieldset disabled><button id="in-disabled">1</button></fieldset>
    <button id="explains" aria-disabled="true">2</button>
    <div style="visibility: hidden"><button id="invisible">3</button></div>
    <div inert><button id="inert">4</button></div>
    <button id="other-tab" tabindex="-1">5</button>
    <a id="no-link">6</a>
    <a id="link" href="#7">7</a>
    <div id="editable" contenteditable="true">8</div>
    <div id="not-editable" contenteditable="false">9</div>
    <details><summary id="summary">10</summary><button id="folded">11</button></details>
    <div id="own" tabindex="0">12</div>
    <button id="button">13</button>
  `);
  expect(ids(controlsIn(region))).toEqual([
    "link",
    "editable",
    "summary",
    "own",
    "button",
  ]);
});

test("a control that explains why it does nothing can have the focus, one that is gone cannot", () => {
  const button = one('<button aria-disabled="true">Save</button>');
  expect(canHaveFocus(button)).toBe(true);
  button.remove();
  expect(canHaveFocus(button)).toBe(false);
});

test("a press belongs to the control around it, also to one that Tab leaves out", () => {
  const tab = one('<button tabindex="-1"><svg></svg></button>');
  expect(controlAt(tab.firstElementChild)).toBe(tab);
  expect(controlAt(one('<div tabindex="-1">Page</div>'))).toBeUndefined();
  expect(controlAt(document)).toBeUndefined();
});

test.each([
  ["<input>", true],
  ['<input type="number">', true],
  ["<textarea></textarea>", true],
  ["<select></select>", true],
  ['<div contenteditable="true"></div>', true],
  ["<input readonly>", false],
  ['<input inputmode="none">', false],
  ['<input type="checkbox">', false],
  ['<input type="range">', false],
  ['<input type="file">', false],
  ['<div contenteditable="false"></div>', false],
  ["<button>Save</button>", false],
])("a phone's keyboard comes with the focus of %s: %s", (html, comes) => {
  expect(opensKeyboard(one(html))).toBe(comes);
});
