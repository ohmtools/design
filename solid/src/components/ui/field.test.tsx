import { render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { PopupSelect } from "~/components/ohmtools/popup-select";
import { renderInApp } from "../../../test/render-in-app";
import { Checkbox } from "./checkbox";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field";
import { Input } from "./input";
import { Label } from "./label";
import { Switch } from "./switch";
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
  await expect
    .element(input)
    .toHaveAccessibleDescription("Of the course. No web address.");
  flush(() => void setError("Too long."));
  await expect
    .element(input)
    .toHaveAccessibleDescription("Of the course. Too long.");
  flush(() => void setError(""));
  await expect.element(input).toHaveAccessibleDescription("Of the course.");

  flush(() => void setDisabled(true));
  await expect.element(input).toBeDisabled();
});

test("an error without a text leaves no gap", () => {
  const Invalid = (props: { error?: JSX.Element }) => (
    <Field invalid>
      <FieldLabel>Address</FieldLabel>
      <Input />
      {props.error}
    </Field>
  );
  const heightOf = (ui: () => JSX.Element) =>
    render(ui).container.getBoundingClientRect().height;
  expect(
    heightOf(() => <Invalid error={<FieldError>{""}</FieldError>} />),
  ).toBe(heightOf(() => <Invalid />));
});

test("a field names a textarea, too", async () => {
  render(() => (
    <Field>
      <FieldLabel>Remark</FieldLabel>
      <Textarea />
    </Field>
  ));
  await expect
    .element(page.getByRole("textbox", { name: "Remark" }))
    .toBeVisible();
});

test("a textarea grows with its text", () => {
  const [text, setText] = createSignal("");
  render(() => (
    <Textarea aria-label="Remark" value={text()} onValueChange={setText} />
  ));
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
        <Checkbox
          checked={checked()}
          onCheckedChange={setChecked}
          disabled={disabled()}
        />
        Exam
      </Label>
      <Label>Later</Label>
    </div>
  ));
  const opacity = (element: Element) => getComputedStyle(element).opacity;
  const box = screen.getByRole("checkbox", { name: "Exam" });
  expect([
    opacity(box.parentElement!),
    opacity(box),
    opacity(screen.getByText("Later")),
  ]).toEqual(["0.5", "1", "1"]);
  screen.getByText("Exam").click();
  flush();
  expect(box.ariaChecked).toBe("false");

  flush(() => void setDisabled(false));
  expect(opacity(box.parentElement!)).toBe("1");
  screen.getByText("Exam").click();
  flush();
  expect(box.ariaChecked).toBe("true");
});

test("a switch or a checkbox keeps its size in a field, everything else is as wide as that", () => {
  render(() => (
    <Field class="w-60">
      <FieldLabel>Wifi</FieldLabel>
      <Switch />
      <Checkbox />
      <Input />
    </Field>
  ));
  const width = (role: string) =>
    screen.getByRole(role).getBoundingClientRect().width;
  expect(["switch", "checkbox", "textbox"].map(width)).toEqual([32, 16, 240]);
});

test("a select shows that its field is invalid as an input does", async () => {
  const [invalid, setInvalid] = createSignal(false);
  renderInApp(() => (
    <Field invalid={invalid()}>
      <PopupSelect
        title="Room"
        value={undefined}
        onValueChange={() => {}}
        options={[]}
      />
    </Field>
  ));
  const border = () =>
    getComputedStyle(page.getByRole("combobox").element()).borderTopColor;
  const before = border();
  flush(() => void setInvalid(true));
  await expect.element(page.getByRole("combobox")).toBeInvalid();
  await expect.poll(border).not.toBe(before);
});
