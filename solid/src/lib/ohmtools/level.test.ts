import { renderHook } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { beforeEach, expect, test, vi } from "vitest";
import { createLevel, type Level } from "./level";
import { openLevel } from "./page-history";

const said: string[] = [];
vi.mock("./page-history", () => ({
  openLevel: vi.fn(({ isPage, order }: { isPage: boolean; order: number }) => {
    const name = `${isPage ? "page" : "sheet"} ${order}`;
    said.push(`open ${name}`);
    return () => said.push(`close ${name}`);
  }),
}));

beforeEach(() => void said.splice(0));

function createExample() {
  const [level, setLevel] = createSignal<Level>();
  const { cleanup } = renderHook(() => createLevel(level));
  const opening = { order: 7, opener: () => undefined };
  const set = (
    as: "page" | "sheet" | undefined,
    back: Level["back"] = () => true,
  ) => {
    setLevel(as && { layer: "cover", isPage: as === "page", opening, back });
    flush();
  };
  return { set, cleanup };
}

test("a level is open for as long as there is one, a component that goes takes it along", () => {
  const { set, cleanup } = createExample();
  expect(said).toEqual([]);
  set("sheet");
  set(undefined);
  set("page");
  cleanup();
  expect(said).toEqual([
    "open sheet 7",
    "close sheet 7",
    "open page 7",
    "close page 7",
  ]);
});

test("a turn that makes a sheet of a page closes and opens in the same task, so that the entry in the history stays", () => {
  const { set } = createExample();
  set("page");
  set("sheet");
  expect(said.slice(1)).toEqual(["close page 7", "open sheet 7"]);
});

test("back runs what the level says now, though the level itself was opened with something else", () => {
  const { set } = createExample();
  set("page");
  set("page", () => false);
  expect(said).toEqual(["open page 7"]);
  const [{ back }] = vi.mocked(openLevel).mock.lastCall!;
  expect(back(false)).toBe(false);
});
