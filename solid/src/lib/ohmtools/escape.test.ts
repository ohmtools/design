import { afterEach, beforeEach, expect, test } from "vitest";
import { goesBack } from "./escape";

let page: HTMLElement;

beforeEach(() => {
  page = document.body.appendChild(document.createElement("div"));
  page.innerHTML = "<input>";
  document.body.append(document.createElement("button"));
});
afterEach(() => document.body.replaceChildren());

function press(from: Element, init: KeyboardEventInit = {}) {
  let answer: boolean | undefined;
  const listen = (event: KeyboardEvent) => (answer = goesBack(event, page));
  window.addEventListener("keydown", listen);
  const event = { key: "Escape", bubbles: true, cancelable: true, ...init };
  from.dispatchEvent(new KeyboardEvent("keydown", event));
  window.removeEventListener("keydown", listen);
  return answer;
}

test("Esc goes back from anywhere on the page and with the focus on nothing, no other key does", () => {
  expect(press(page.querySelector("input")!)).toBe(true);
  expect(press(document.body)).toBe(true);
  expect(press(page, { key: "Enter" })).toBe(false);
});

test("Esc pressed in something that is not on the page is not the page's", () => {
  expect(press(document.querySelector("button")!)).toBe(false);
});

test("a page that something covers is not left", () => {
  page.parentElement!.inert = true;
  expect(press(document.body)).toBe(false);
  page.parentElement!.inert = false;
});

test("a field or a popup that has used the Esc keeps it", () => {
  const field = page.querySelector("input")!;
  field.addEventListener("keydown", (event) => event.preventDefault());
  expect(press(field)).toBe(false);
});

test("holding Esc goes back one level: the browser's repeats count for nothing", () => {
  expect(press(page, { repeat: true })).toBe(false);
});

test("an Esc that ends an input method's composition does not go back, in Safari neither, where only 229 tells", () => {
  expect(press(page, { isComposing: true })).toBe(false);
  expect(press(page, { keyCode: 229 })).toBe(false);
});
