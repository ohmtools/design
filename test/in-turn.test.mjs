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

test("what lies over a popup shown anew comes anew, too, or it would lie under it", () => {
  const frames = [];
  globalThis.requestAnimationFrame = (run) => frames.push(run);
  const shown = [];
  const anew = (name) => () => shown.push(name) > 0;
  // As a dialog does whose own element fits the step: gone first, then back in its turn.
  const stays = (name, order) =>
    showInTurn(order, (overAnother) => {
      if (overAnother) showInTurn(order, anew(name));
      return false;
    });
  stays("dialog", 3);
  stays("under the settings", 1);
  showInTurn(2, anew("settings"));
  showInTurn(4, anew("question"));
  frames.shift()();
  assert.deepEqual(shown, ["settings", "dialog", "question"]);
});
