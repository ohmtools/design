import { render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { AppShell } from "~/components/ohmtools/app-shell";
import { untilLoaded } from "./late";
import { toast } from "./toasts";
import { createOffline } from "./updates";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout"] });
  vi.stubGlobal("fetch", async () => new Response());
});
afterEach(() => {
  toast.dismiss();
  flush();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** A part that fails until it is told to come */
function part() {
  let isDown = true;
  void untilLoaded(async () => {
    if (isDown) throw new TypeError("Importing a module script failed.");
  });
  return () => (isDown = false);
}

test("a message about missing parts that was wiped away does not come back as one of them arrives", async () => {
  render(() => {
    createOffline("/sw.js", { text: (key) => key });
    return (
      <AppShell locale="en" title="App" brand="App">
        <p>Text</p>
      </AppShell>
    );
  });
  const [bringMenu, bringDialog] = [part(), part()];
  await vi.advanceTimersByTimeAsync(4000);
  flush();
  expect(toast.toasts().map(({ title }) => title)).toEqual(["partMissing"]);
  toast.dismiss();
  flush();
  bringMenu();
  await vi.advanceTimersByTimeAsync(2000);
  flush();
  expect(toast.toasts()).toEqual([]);
  bringDialog();
  await vi.advanceTimersByTimeAsync(2000);
});
