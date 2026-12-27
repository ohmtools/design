import { render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { Button } from "./button";

test("a button with aria-disabled is reached by Tab and does nothing until it is enabled", async () => {
  const [locked, setLocked] = createSignal(true);
  const press = vi.fn();
  render(() => (
    <Button aria-disabled={locked() ? "true" : "false"} onClick={press}>
      Export
    </Button>
  ));
  const button = screen.getByRole("button");
  await userEvent.tab();
  expect(document.activeElement).toBe(button);
  await userEvent.keyboard("{Enter}");
  button.click();
  expect(press).not.toHaveBeenCalled();

  setLocked(false);
  flush();
  button.click();
  expect(press).toHaveBeenCalledOnce();
});

test("what an app gives a button reaches the element, together with the button's own", async () => {
  let element: HTMLButtonElement | undefined;
  const [variant, setVariant] = createSignal<"ghost" | "outline">("ghost");
  render(() => (
    <Button
      ref={(button) => (element = button)}
      variant={variant()}
      class="px-9"
      type="submit"
    />
  ));
  expect(element).toBe(screen.getByRole("button"));
  expect(element!.type).toBe("submit");
  expect(getComputedStyle(element!).paddingLeft).toBe("36px");
  expect(getComputedStyle(element!).boxShadow).toBe("none");
  setVariant("outline");
  flush();
  expect(getComputedStyle(element!).boxShadow).not.toBe("none");
});

test("an app's `ref` gets the button once, not again with every change to the button", () => {
  const [pressed, setPressed] = createSignal(false);
  const found = vi.fn();
  render(() => (
    <Button
      ref={(button) => found(button)}
      aria-pressed={pressed() ? "true" : "false"}
    >
      Notes
    </Button>
  ));
  for (const next of [true, false]) {
    setPressed(next);
    flush();
  }
  expect(found).toHaveBeenCalledOnce();
});
