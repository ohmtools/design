import { render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vitest";
import { ToggleGroup, ToggleGroupItem } from "./toggle-group";

test("a group's buttons follow `disabled` when it and the value come from the same state", () => {
  const [state, setState] = createSignal({ kinds: ["lab"], locked: false });
  render(() => (
    <ToggleGroup
      value={state().kinds}
      disabled={state().locked}
      onValueChange={() => {}}
    >
      <ToggleGroupItem value="lab">Laboratory</ToggleGroupItem>
    </ToggleGroup>
  ));
  const isOff = () => screen.getByRole("button").ariaDisabled === "true";
  const seen = [isOff()];
  for (const locked of [true, false]) {
    setState((now) => ({ ...now, locked }));
    flush();
    seen.push(isOff());
  }
  expect(seen).toEqual([false, true, false]);
});
