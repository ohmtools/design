import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { lost, untilLoaded } from "./late";

const answer = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout"] });
  vi.stubGlobal("fetch", answer);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  answer.mockReset();
});

/** Tries the part again and again and tells how many are lost after each time. */
async function lostAfter(...isThere: boolean[]) {
  const before = lost();
  let loads = 0;
  const load = async () => {
    if (loads++ === isThere.length) return "there";
    throw new TypeError("Importing a module script failed.");
  };
  const loaded = untilLoaded(load);
  const counts: number[] = [];
  for (const one of isThere) {
    answer.mockImplementation(async () => {
      if (!one) throw new TypeError("offline");
      return new Response();
    });
    await vi.advanceTimersByTimeAsync(2000);
    counts.push(lost() - before);
  }
  expect(await loaded).toBe("there");
  return counts;
}

test("a part that fails twice in a row although the server answers is lost, once", async () => {
  expect(await lostAfter(true, true, true, false, true, true)).toEqual([
    0, 1, 1, 1, 1, 1,
  ]);
  expect(answer).toHaveBeenCalledTimes(2);
  expect(answer.mock.lastCall![1]).toMatchObject({
    method: "HEAD",
    cache: "no-store",
  });
});

test("one that the network keeps back is not", async () => {
  expect(await lostAfter(false, false, true, false, true)).toEqual([
    0, 0, 0, 0, 0,
  ]);
});

test("nor while the server only says that something is wrong with it", async () => {
  const before = lost();
  answer.mockResolvedValue(new Response("", { status: 502 }));
  let isDown = true;
  const loaded = untilLoaded(async () => {
    if (isDown) throw new TypeError("Failed to fetch");
  });
  await vi.advanceTimersByTimeAsync(6000);
  isDown = false;
  await vi.advanceTimersByTimeAsync(2000);
  await loaded;
  expect(lost()).toBe(before);
});

test("a server that brings the app by its page for unknown addresses is there, too", async () => {
  const before = lost();
  answer.mockResolvedValue(new Response("", { status: 404 }));
  let isGone = true;
  const loaded = untilLoaded(async () => {
    if (isGone) throw new TypeError("Failed to fetch");
  });
  await vi.advanceTimersByTimeAsync(4000);
  isGone = false;
  await vi.advanceTimersByTimeAsync(2000);
  await loaded;
  expect(lost()).toBe(before + 1);
});
