import { createRoot } from "solid-js";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import {
  focusIsLost,
  focusQuietly,
  followFocus,
  lastInput,
  lastUsed,
  pressedButtons,
  takesFocus,
} from "./last-used";

const byId = (id: string) => document.getElementById(id)!;

let stop: () => void;
beforeEach(() => {
  stop = createRoot((dispose) => {
    followFocus();
    return dispose;
  });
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
    byId("icon").dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, pointerType }),
    );
  press("touch");
  expect(lastUsed()[0]).toBe(byId("other"));
  press("mouse");
  expect(lastUsed()[0]).toBe(byId("open"));
});

test("the last input is known from the first press on", async () => {
  const press = (pointerType: string) =>
    byId("open").dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, pointerType }),
    );
  await userEvent.keyboard("{Enter}");
  expect(lastInput()).toBe("keyboard");
  press("mouse");
  expect(lastInput()).toBe("mouse");
  press("touch");
  expect(lastInput()).toBe("touch");
});

test("only the last few are remembered, so that what is gone is not kept in memory", () => {
  for (let i = 0; i < 20; i++)
    document.body.append(document.createElement("button"));
  document.querySelectorAll("button").forEach((one) => one.focus());
  expect(lastUsed()).toHaveLength(8);
});

test("the focus goes to no field that opens a phone's keyboard and to nothing that is gone or cannot take it", () => {
  const taking = () =>
    ["open", "link", "search", "check"].filter((id) => takesFocus(byId(id)));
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

test("the focus is lost on nothing and on what has just become inert or hidden", () => {
  expect(focusIsLost()).toBe(true);
  for (const lose of [
    (one: HTMLElement) => (one.inert = true),
    (one: HTMLElement) => (one.style.visibility = "hidden"),
  ]) {
    byId("open").focus();
    expect(focusIsLost()).toBe(false);
    lose(byId("open"));
    expect(focusIsLost()).toBe(true);
    byId("open").inert = false;
  }
});

const show = (html: string) =>
  document.body.insertAdjacentHTML("beforeend", html);
const hasFocus = (id: string) =>
  expect.poll(() => document.activeElement?.id).toBe(id);
const staysOnNothing = async () => {
  await new Promise((done) => setTimeout(done, 200));
  expect(document.activeElement).toBe(document.body);
};
/** Every way in which a control can lose the focus without anyone moving it */
const LOSSES: Record<string, (one: HTMLElement) => void> = {
  "is taken away": (one) => one.remove(),
  "is hidden": (one) => (one.style.visibility = "hidden"),
  "becomes inert": (one) => (one.inert = true),
};

test.each(Object.keys(LOSSES))(
  "a control that %s leaves the focus in the place it was in: on what was used last there, else on what scrolls",
  async (way) => {
    show(`
      <div id="column" data-cover="column" tabindex="-1">
        <button id="close">Close</button>
        <div id="scroller" data-cover-scroller tabindex="-1">
          <input id="note"><button id="one">One</button><button id="two">Two</button>
        </div>
      </div>
    `);
    for (const id of ["close", "one", "note", "two"]) byId(id).focus();
    LOSSES[way]!(byId("two"));
    await hasFocus("one");
    LOSSES[way]!(byId("one"));
    await hasFocus("scroller");
    byId("close").focus();
    LOSSES[way]!(byId("close"));
    await hasFocus("scroller");
  },
);

test.each(Object.keys(LOSSES))(
  "a place that %s leaves the focus on what was used last in what lies on top, else on that, else on what was used last anywhere",
  async (way) => {
    show(`
      <div id="sheet" data-cover="sheet" tabindex="-1"><button id="more">More</button></div>
      <div id="menu" data-popup tabindex="-1"></div>
      <div id="list" data-popup tabindex="-1"></div>
    `);
    for (const id of ["open", "more", "menu"]) byId(id).focus();
    LOSSES[way]!(byId("menu"));
    LOSSES[way]!(byId("list"));
    await hasFocus("more");
    LOSSES[way]!(byId("more"));
    await hasFocus("sheet");
    LOSSES[way]!(byId("sheet"));
    await hasFocus("open");
  },
);

test("what covers the rest keeps the focus though a press beside it takes that away, and gives it to no field", async () => {
  show(`
    <div id="dialog" data-popup tabindex="-1"><button id="one">One</button><input id="name"></div>
  `);
  byId("one").focus();
  byId("one").blur();
  await hasFocus("one");
  byId("one").remove();
  await hasFocus("dialog");
  byId("name").focus();
  byId("name").blur();
  await hasFocus("dialog");
});

test("in the plain content and in a column a press on plain text leaves the focus on nothing, and there a control may go with it", async () => {
  show(
    `<div id="column" data-cover="column" tabindex="-1"><button id="one">One</button></div>`,
  );
  for (const id of ["one", "open"]) {
    byId(id).focus();
    byId(id).blur();
    await staysOnNothing();
  }
  byId("other").focus();
  byId("other").remove();
  await staysOnNothing();
});

describe.each(["Tab", "a press on plain text"])("left by %s", (by) => {
  const leave = () =>
    by === "Tab"
      ? userEvent.keyboard("{Tab}")
      : userEvent.click(page.getByText("Plain"));
  /** As notes that turn into what they say */
  const goesAsItIsLeft = (id: string, goes: (one: HTMLElement) => void) =>
    byId(id).addEventListener("focusout", () => goes(byId(id)));

  test.each(Object.keys(LOSSES))(
    "a field that %s as it is left lets the focus go",
    async (way) => {
      show(`
        <p>Plain</p>
        <div id="column" data-cover="column" tabindex="-1">
          <button id="insert">Insert</button><textarea id="notes"></textarea>
        </div>
      `);
      goesAsItIsLeft("notes", LOSSES[way]!);
      byId("insert").focus();
      // By a press: in the test before Tab led out of the page.
      await userEvent.click(byId("notes"));
      await leave();
      await staysOnNothing();
    },
  );

  test("what covers the rest keeps it", async () => {
    show(`
      <p>Plain</p>
      <div id="dialog" data-popup tabindex="-1">
        <button id="insert">Insert</button><textarea id="notes"></textarea>
      </div>
    `);
    goesAsItIsLeft("notes", LOSSES["is hidden"]!);
    byId("insert").focus();
    await userEvent.click(byId("notes"));
    await leave();
    await hasFocus("insert");
  });
});

test("where the app puts the focus meanwhile, it stays", async () => {
  show(
    `<div id="dialog" data-popup tabindex="-1"><button id="one">One</button></div>`,
  );
  byId("one").focus();
  byId("one").remove();
  byId("search").focus();
  await new Promise((done) => setTimeout(done, 200));
  expect(document.activeElement).toBe(byId("search"));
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
  document.body.insertAdjacentHTML(
    "beforeend",
    `<div style="height: 5000px"></div>`,
  );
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
