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

test("of two sliders that stand 8px apart, as in a group, the one that is pressed moves", async () => {
  const moved: string[] = [];
  const One = (props: { name: string }) => (
    <Slider
      aria-label={props.name}
      max={10}
      defaultValue={3}
      onValueChange={() => moved.push(props.name)}
      format={(value) => `${value} V`}
    />
  );
  render(() => (
    <div class="flex w-80 flex-col gap-2 p-8">
      <One name="Upper" />
      <One name="Lower" />
    </div>
  ));
  const { x, y, width, height } = document
    .querySelector("[data-slot=slider-track]")!
    .getBoundingClientRect();
  const [upper] = document.querySelectorAll("[data-slot=slider-control]");
  const thumb = { x: x + 8 + (width - 16) * 0.3, y: y + height / 2 };
  // Near its lower edge
  expect(upper!.contains(document.elementFromPoint(thumb.x, thumb.y + 5))).toBe(
    true,
  );
  // The middle of the track
  const frame = page.elementLocator(document.documentElement);
  await frame.click({
    position: { x: x + width * 0.8, y: y + height / 2 },
  });
  expect(new Set(moved)).toEqual(new Set(["Upper"]));
});

test("the types refuse a standing slider, which has no look", () => {
  const Standing = () => (
    // @ts-expect-error: its track would lie across it
    <Slider orientation="vertical" aria-label="Time" format={String} />
  );
  expect(Standing).toBeTypeOf("function");
});
