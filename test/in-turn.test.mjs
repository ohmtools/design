import assert from "node:assert/strict";
import { test } from "node:test";
import { showInTurn } from "../shadcn/src/lib/ohmtools/in-turn.ts";

test("popups a turned phone shows anew come in the order they were opened, whichever asks first", async () => {
  const frames = [];
  globalThis.requestAnimationFrame = (run) => frames.push(run);
  const shown = [];
  showInTurn(3, () => shown.push("question"));
  // Each component hears of the turn in a task of its own.
  await null;
  showInTurn(1, () => shown.push("panel"));
  const stop = showInTurn(2, () => shown.push("closed meanwhile"));
  showInTurn(2, () => shown.push("dialog"));
  stop();
  for (const run of frames.splice(0)) run();
  assert.deepEqual(shown, ["panel", "dialog", "question"]);
  showInTurn(1, () => shown.push("next turn"));
  for (const run of frames.splice(0)) run();
  assert.equal(shown.at(-1), "next turn");
});
