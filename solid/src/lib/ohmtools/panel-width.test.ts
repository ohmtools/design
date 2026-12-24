import { createRoot, createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { createColumn, type WidthRange } from "./panel-width";

const { innerWidth, innerHeight } = window;
beforeEach(() => page.viewport(1600, 900));
let dispose: (() => void)[] = [];
afterEach(async () => {
  for (const end of dispose) end();
  dispose = [];
  localStorage.clear();
  await page.viewport(innerWidth, innerHeight);
});

let keys = 0;
const freshKey = () => `test.width.${++keys}`;

function column(range?: WidthRange, key = freshKey()) {
  const [shown, setShown] = createSignal(true);
  const [storageKey, setStorageKey] = createSignal(key);
  const [bounds, setBounds] = createSignal(range);
  const made = createRoot((end) => {
    dispose.push(end);
    return createColumn({ shown, storageKey, range: bounds });
  });
  flush();
  return { ...made, key, setShown, setStorageKey, setBounds };
}

test("without a range a column is 340px wide, between 280 and 480", () => {
  const { width, bounds } = column();
  expect(width()).toBe(340);
  expect(bounds()).toEqual({ min: 280, max: 480, initial: 340 });
  expect(column({ min: 400, max: 500 }).width()).toBe(400);
});

test("this device remembers a width as whole px, but not the initial one", () => {
  const { width, resize, reset, key } = column();
  resize(400.6);
  flush();
  expect(width()).toBe(401);
  expect(localStorage.getItem(key)).toBe("401");
  resize(340);
  expect(localStorage.getItem(key)).toBe(null);
  resize(300);
  reset();
  flush();
  expect(width()).toBe(340);
  expect(localStorage.getItem(key)).toBe(null);
});

test("a remembered width counts within today's range, what cannot be read counts as none", () => {
  const key = freshKey();
  localStorage.setItem(key, "900");
  const { width, setShown } = column(undefined, key);
  expect(width()).toBe(480);
  setShown(false);
  const other = freshKey();
  localStorage.setItem(other, "wide");
  expect(column(undefined, other).width()).toBe(340);
});

test("without storage a width lasts until the page closes", () => {
  const refuse = () => {
    throw new DOMException("no", "SecurityError");
  };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(refuse);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(refuse);
  const first = column();
  first.resize(400);
  flush();
  expect(first.width()).toBe(400);
  first.setShown(false);
  flush();
  expect(column(undefined, first.key).width()).toBe(400);
});

test("a panel that shows another one in turn takes that one's range and width", () => {
  const notes = freshKey();
  localStorage.setItem(notes, "310");
  const { width, resize, setStorageKey, setBounds, key } = column({
    min: 300,
    max: 560,
    initial: 400,
  });
  resize(500);
  setStorageKey(notes);
  setBounds(undefined);
  flush();
  expect(width()).toBe(310);
  resize(320);
  setStorageKey(key);
  setBounds({ min: 300, max: 560, initial: 400 });
  flush();
  expect(width()).toBe(500);
  expect(localStorage.getItem(notes)).toBe("320");
});

test("a column takes the room from the other one, whose own width comes back as it closes", () => {
  const groups = column({ min: 300, max: 560, initial: 400 });
  const notes = column();
  flush();
  groups.resize(900);
  flush();
  expect([groups.width(), notes.width()]).toEqual([520, 280]);
  notes.resize(330);
  flush();
  expect([groups.width(), notes.width()]).toEqual([470, 330]);
  notes.setShown(false);
  flush();
  expect(groups.width()).toBe(520);
  notes.setShown(true);
  groups.setShown(false);
  flush();
  expect(notes.width()).toBe(330);
});
