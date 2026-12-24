import { render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { Checkbox } from "./checkbox";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field";
import { Input } from "./input";
import { Label } from "./label";
import { Slider } from "./slider";
import { Textarea } from "./textarea";

test("a field ties its control to label, hint and error by itself, and shows the error while it is invalid", async () => {
  const [error, setError] = createSignal("");
  const [disabled, setDisabled] = createSignal(false);
  render(() => (
    <Field invalid={!!error()} disabled={disabled()}>
      <FieldLabel>Address</FieldLabel>
      <Input value="ohm" />
      <FieldDescription>Of the course.</FieldDescription>
      <FieldError>{error()}</FieldError>
    </Field>
  ));
  const input = page.getByRole("textbox", { name: "Address" });
  await expect.element(input).toHaveAccessibleDescription("Of the course.");
  await expect.element(input).not.toBeInvalid();

  flush(() => void setError("No web address."));
  await expect.element(input).toBeInvalid();
  await expect.element(input).toHaveAccessibleDescription("Of the course. No web address.");
  flush(() => void setError("Too long."));
  await expect.element(input).toHaveAccessibleDescription("Of the course. Too long.");
  flush(() => void setError(""));
  await expect.element(input).toHaveAccessibleDescription("Of the course.");

  flush(() => void setDisabled(true));
  await expect.element(input).toBeDisabled();
});

test("a field names a textarea and a slider, too", async () => {
  const [value, setValue] = createSignal(0);
  render(() => (
    <>
      <Field>
        <FieldLabel>Remark</FieldLabel>
        <Textarea />
      </Field>
      <Field>
        <FieldLabel>Time</FieldLabel>
        <Slider
          max={10}
          value={value()}
          onValueChange={setValue}
          format={(value) => `t = ${value / 10} T`}
        />
      </Field>
    </>
  ));
  await expect.element(page.getByRole("textbox", { name: "Remark" })).toBeVisible();
  const slider = page.getByRole("slider", { name: "Time" });
  await expect.element(slider).toHaveAttribute("aria-valuetext", "t = 0 T");
  flush(() => void setValue(5));
  await expect.element(slider).toHaveAttribute("aria-valuetext", "t = 0.5 T");
});

test("a textarea grows with its text", () => {
  const [text, setText] = createSignal("");
  render(() => <Textarea aria-label="Remark" value={text()} onValueChange={setText} />);
  const area = screen.getByRole("textbox");
  const { height } = area.getBoundingClientRect();
  flush(() => void setText("One\nTwo\nThree\nFour\nFive"));
  expect(area.getBoundingClientRect().height).toBeGreaterThan(height + 20);
});

test("a label dims with the disabled control inside it, once and nothing beside it", async () => {
  const [disabled, setDisabled] = createSignal(true);
  const [checked, setChecked] = createSignal(false);
  render(() => (
    <div>
      <Label>
        <Checkbox checked={checked()} onCheckedChange={setChecked} disabled={disabled()} />
        Exam
      </Label>
      <Label>Later</Label>
    </div>
  ));
  const opacity = (element: Element) => getComputedStyle(element).opacity;
  const box = screen.getByRole("checkbox", { name: "Exam" });
  expect([opacity(box.parentElement!), opacity(box), opacity(screen.getByText("Later"))]).toEqual([
    "0.5",
    "1",
    "1",
  ]);
  screen.getByText("Exam").click();
  flush();
  expect(box.ariaChecked).toBe("false");

  flush(() => void setDisabled(false));
  expect(opacity(box.parentElement!)).toBe("1");
  screen.getByText("Exam").click();
  flush();
  expect(box.ariaChecked).toBe("true");
});
