import { render } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { createSignal } from "solid-js";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Field } from "./field";
import { Slider } from "./slider";

async function fromEndToEnd(
  around: (slider: () => JSX.Element) => JSX.Element,
) {
  const [value, setValue] = createSignal(3);
  render(() =>
    around(() => (
      <Slider
        aria-label="Time"
        max={10}
        value={value()}
        onValueChange={setValue}
        format={(value) => `t = ${value / 10} T`}
      />
    )),
  );
  const slider = page.getByRole("slider", { name: "Time" });
  const says = (text: string) =>
    expect.element(slider).toHaveAttribute("aria-valuetext", text);
  await says("t = 0.3 T");
  (slider.element() as HTMLElement).focus();
  await userEvent.keyboard("{Home}");
  await says("t = 0 T");
  await userEvent.keyboard("{End}");
  await says("t = 1 T");
}

test("a slider goes from one end to the other by keys and says where it is", () =>
  fromEndToEnd((slider) => slider()));

// Once it passes, UI SDK is repaired: the label of a field may name a slider again.
test.fails("a slider in a field does, too", () =>
  fromEndToEnd((slider) => <Field>{slider()}</Field>),
);
