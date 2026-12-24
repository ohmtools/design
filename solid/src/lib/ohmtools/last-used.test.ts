import { afterEach, beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import {
  focusIsLost,
  focusQuietly,
  lastUsed,
  pressedButtons,
  rememberUse,
  takesFocus,
} from "./last-used";

const byId = (id: string) => document.getElementById(id)!;

let stop: () => void;
beforeEach(() => {
  stop = rememberUse();
  document.body.innerHTML = `
    <button id="open"><span id="icon">x</span> Open</button>
    <button id="other">Other</button>
    <a id="link" href="#x">Link</a>
    <input id="search">
    <input id="check" type="checkbox">
    <div id="container" tabindex="-1"><p id="text">Text</p></div>
  `;
});
afterEach(() => {
  stop();
  document.body.replaceChildren();
});

test("used is what was focused or pressed, the newest first and each once", () => {
  byId("open").focus();
  byId("other").focus();
  byId("open").focus();
  expect(lastUsed().slice(0, 2)).toEqual([byId("open"), byId("other")]);
});

test("a pressed button counts though Safari does not focus it, a press on plain text does not", () => {
  byId("other").focus();
  byId("icon").click();
  byId("text").click();
  byId("container").focus();
  expect(lastUsed()[0]).toBe(byId("open"));
});

test("a mouse uses a button as it goes down on it, where a menu opens; a finger may only begin to scroll", () => {
  byId("other").focus();
  const press = (pointerType: string) =>
    byId("icon").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType }));
  press("touch");
  expect(lastUsed()[0]).toBe(byId("other"));
  press("mouse");
  expect(lastUsed()[0]).toBe(byId("open"));
});

test("only the last few are remembered, so that what is gone is not kept in memory", () => {
  for (let i = 0; i < 20; i++) document.body.append(document.createElement("button"));
  document.querySelectorAll("button").forEach((one) => one.focus());
  expect(lastUsed()).toHaveLength(8);
});

test("the focus goes to no field that opens a phone's keyboard and to nothing that is gone or cannot take it", () => {
  const taking = () => ["open", "link", "search", "check"].filter((id) => takesFocus(byId(id)));
  expect(taking()).toEqual(["open", "link", "check"]);
  byId("open").hidden = true;
  byId("link").inert = true;
  (byId("check") as HTMLInputElement).disabled = true;
  expect(taking()).toEqual([]);
  const gone = byId("other");
  gone.remove();
  expect(takesFocus(gone)).toBe(false);
  const editable = document.body.appendChild(document.createElement("div"));
  editable.contentEditable = "true";
  expect(takesFocus(editable)).toBe(false);
});

test("the focus is lost on nothing and on what has just become inert", () => {
  expect(focusIsLost()).toBe(true);
  byId("container").tabIndex = 0;
  byId("container").focus();
  expect(focusIsLost()).toBe(false);
  byId("container").inert = true;
  expect(focusIsLost()).toBe(true);
});

test("after a touch a focus set by script shows no ring, though something was typed since; after Tab it does", async () => {
  const ring = () => {
    focusQuietly(byId("open"));
    return byId("open").matches(":focus-visible");
  };
  const touch = { bubbles: true, pointerType: "touch" };
  byId("search").dispatchEvent(new PointerEvent("pointerdown", touch));
  byId("search").focus();
  await userEvent.keyboard("Maths");
  expect(ring()).toBe(false);
  await userEvent.keyboard("{Tab}");
  expect(ring()).toBe(true);
  await userEvent.click(page.getByText("Other"));
  expect(ring(), "after the mouse the browser decides").toBe(false);
});

test("the focus is given without scrolling", () => {
  document.body.insertAdjacentHTML("beforeend", `<div style="height: 5000px"></div>`);
  const far = document.body.appendChild(document.createElement("button"));
  focusQuietly(far);
  expect(document.activeElement).toBe(far);
  expect(scrollY).toBe(0);
});

test("the pressed buttons are those that say so", () => {
  byId("open").ariaPressed = "true";
  byId("other").ariaPressed = "false";
  expect(pressedButtons()).toEqual([byId("open")]);
});
