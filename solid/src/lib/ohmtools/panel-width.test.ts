import { createRoot, createSignal, flush } from "solid-js";
import {
  afterEach,
  beforeEach,
  expect,
  onTestFinished,
  test,
  vi,
} from "vitest";
import { page } from "vitest/browser";
import { createColumns, type WidthRange } from "./panel-width";

const { innerWidth, innerHeight } = window;
let dispose: (() => void)[] = [];
const inRoot = <T>(create: () => T) =>
  createRoot((end) => {
    dispose.push(end);
    return create();
  });
let shell: ReturnType<typeof createColumns>;
beforeEach(async () => {
  await page.viewport(1600, 900);
  shell = inRoot(createColumns);
});
afterEach(async () => {
  for (const end of dispose.reverse()) end();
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
  const made = inRoot(() =>
    shell.createColumn({ shown, storageKey, range: bounds }),
  );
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

test("without storage a width lasts until the page closes, also of a panel that shows another one in turn", () => {
  const refuse = () => {
    throw new DOMException("no", "SecurityError");
  };
  const blocked = vi
    .spyOn(window, "localStorage", "get")
    .mockImplementation(refuse);
  const { width, resize, reset, setStorageKey, key } = column();
  resize(400);
  flush();
  expect(width()).toBe(400);
  setStorageKey(freshKey());
  flush();
  expect(width()).toBe(340);
  setStorageKey(key);
  flush();
  expect(width()).toBe(400);
  reset();
  flush();
  expect(width()).toBe(340);
  blocked.mockRestore();
});

test("a column has the width this device keeps, not one from before in this page", () => {
  const key = freshKey();
  const first = column(undefined, key);
  first.resize(400);
  first.setShown(false);
  localStorage.clear();
  expect(column(undefined, key).width()).toBe(340);
});

test("a width given in another tab counts here, too", async () => {
  const { width, key } = column();
  const frame = document.createElement("iframe");
  document.body.append(frame);
  frame.contentWindow!.localStorage.setItem(key, "400");
  await expect.poll(width).toBe(400);
  frame.contentWindow!.localStorage.removeItem(key);
  await expect.poll(width).toBe(340);
  frame.remove();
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

test("a column takes no room in another shell, nor once it is gone", () => {
  const groups = column({ min: 300, max: 560, initial: 560 });
  const own = shell;
  shell = inRoot(createColumns);
  column();
  expect(groups.width()).toBe(560);
  shell = own;
  column();
  expect(groups.width()).toBeLessThan(560);
  dispose.pop()?.();
  flush();
  expect(groups.width()).toBe(560);
});

test("with larger text a column begins wider and may grow further, but a remembered width stays", () => {
  document.documentElement.style.fontSize = "24px";
  onTestFinished(() => {
    document.documentElement.style.removeProperty("font-size");
  });
  const { width, bounds, key, setShown } = column();
  expect(width()).toBe(510);
  expect(bounds()).toEqual({ min: 280, max: 720, initial: 510 });
  setShown(false);
  localStorage.setItem(key, "300");
  expect(column(undefined, key).width()).toBe(300);
});

test("a range with one end only has the other one at least there", () => {
  for (const range of [{ min: 500 }, { max: 200 }]) {
    const { min, max, initial } = column(range).bounds();
    expect.soft(min, JSON.stringify(range)).toBeLessThanOrEqual(max);
    expect.soft(initial).toBeLessThanOrEqual(max);
  }
});
