import { render } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Label } from "./label";
import { Switch } from "./switch";

test("a switch is named by its label and turns by it, by a click and by the space key", async () => {
  const [isOn, setOn] = createSignal(false);
  render(() => (
    <Label>
      <Switch checked={isOn()} onCheckedChange={setOn} />
      By itself
    </Label>
  ));
  const control = page.getByRole("switch", { name: "By itself" });
  await expect.element(control).not.toBeChecked();
  await page.getByText("By itself").click();
  await expect.element(control).toBeChecked();
  await control.click();
  expect(isOn()).toBe(false);
  (control.element() as HTMLElement).focus();
  await userEvent.keyboard(" ");
  expect(isOn()).toBe(true);
});

test("the thumb stays within its track at both ends", async () => {
  const [isOn, setOn] = createSignal(false);
  render(() => (
    <Switch aria-label="By itself" checked={isOn()} onCheckedChange={setOn} />
  ));
  const track = page.getByRole("switch").element();
  const gaps = () => {
    const outer = track.getBoundingClientRect();
    const inner = track.firstElementChild!.getBoundingClientRect();
    return [inner.left - outer.left, outer.right - inner.right];
  };
  await expect.poll(gaps).toEqual([2, 14]);
  setOn(true);
  await expect.poll(gaps).toEqual([14, 2]);
});
