import { render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vitest";
import { Checkbox } from "./checkbox";

test("a checkbox for several, some of them checked, has a line where a checked one has a tick", () => {
  const [checked, setChecked] = createSignal<boolean | "indeterminate">(false);
  render(() => <Checkbox aria-label="All" checked={checked()} />);
  const box = screen.getByRole("checkbox");
  const look = (now: boolean | "indeterminate") => {
    flush(() => void setChecked(now));
    return {
      state: box.ariaChecked,
      ground: getComputedStyle(box).backgroundColor,
      drawn: [...box.querySelectorAll("path")]
        .map((path) => path.getBoundingClientRect())
        .filter(({ width }) => width > 0)
        .map(({ width, height }) => (height < width / 4 ? "line" : "tick")),
    };
  };
  const empty = look(false);
  const { ground } = look(true);
  expect(empty).toMatchObject({ state: "false", drawn: [] });
  expect(ground).not.toBe(empty.ground);
  expect(look(true)).toEqual({ state: "true", ground, drawn: ["tick"] });
  const some = look("indeterminate");
  expect(some).toEqual({ state: "mixed", ground, drawn: ["line"] });
});
