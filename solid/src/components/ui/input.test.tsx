import { createSignal } from "solid-js";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { renderInApp } from "../../../test/render-in-app";
import { Input } from "./input";

test("a date the app holds keeps its other parts while one of them is typed anew", async () => {
  const [day, setDay] = createSignal("2026-02-20");
  renderInApp(() => (
    <Input
      type="date"
      aria-label="Day"
      value={day()}
      onValueChange={(value) => setDay(value)}
    />
  ));
  await userEvent.tab();
  // The first part is the month or the day, as the browser's language has it.
  await userEvent.keyboard("{Backspace}11");
  await expect
    .element(page.getByLabelText("Day"))
    .toHaveValue(expect.stringMatching(/^2026-/));
});

test("a number the app holds can be typed anew as if nobody held it", async () => {
  const [level, setLevel] = createSignal("-5");
  renderInApp(() => (
    <Input
      type="number"
      step="any"
      aria-label="Level"
      value={level()}
      onValueChange={(value) => setLevel(value)}
    />
  ));
  const field = page.getByLabelText("Level");
  await userEvent.tab();
  for (const [keys, typed] of [
    ["{End}{Backspace}3", -3],
    ["{ControlOrMeta>}a{/ControlOrMeta}1.5", 1.5],
    ["{ControlOrMeta>}a{/ControlOrMeta}1e2", 100],
  ] as const) {
    await userEvent.keyboard(keys);
    await expect.element(field, { timeout: 500 }).toHaveValue(typed);
    expect(Number(level())).toBe(typed);
  }
});

test("a date the app refuses gives way to the app's own once the field is left", async () => {
  const [day, setDay] = createSignal("2026-02-20");
  renderInApp(() => (
    <>
      <Input
        type="date"
        aria-label="Day"
        value={day()}
        onValueChange={(value) => {
          if (value.startsWith("2026-")) setDay(value);
        }}
      />
      <p>Elsewhere</p>
    </>
  ));
  const field = page.getByLabelText("Day");
  for (const [typed, left] of [
    ["2026-03-01", "2026-03-01"],
    ["", "2026-03-01"],
    ["2025-03-01", "2026-03-01"],
  ] as const) {
    await field.fill(typed);
    await page.getByText("Elsewhere").click();
    await expect.element(field, { timeout: 500 }).toHaveValue(left);
  }
});

test("a date and a time show what the app says, at first and later", async () => {
  const [day, setDay] = createSignal("2026-02-20");
  const [time, setTime] = createSignal("08:15");
  renderInApp(() => (
    <>
      <Input type="date" aria-label="Day" value={day()} />
      <Input type="time" aria-label="Time" value={time()} />
    </>
  ));
  await expect.element(page.getByLabelText("Day")).toHaveValue("2026-02-20");
  await expect.element(page.getByLabelText("Time")).toHaveValue("08:15");
  setDay("2026-03-01");
  setTime("");
  await expect.element(page.getByLabelText("Day")).toHaveValue("2026-03-01");
  await expect.element(page.getByLabelText("Time")).toHaveValue("");
});

test("an app can take the date only as the field is left, and one nobody holds stays", async () => {
  const [day, setDay] = createSignal("2026-02-20");
  renderInApp(() => (
    <>
      <Input
        type="date"
        aria-label="Day"
        value={day()}
        onBlur={(event) => setDay(event.currentTarget.value)}
      />
      <Input type="date" aria-label="Free" defaultValue="2026-02-20" />
      <p>Elsewhere</p>
    </>
  ));
  for (const name of ["Day", "Free"]) {
    await page.getByLabelText(name).fill("2026-03-01");
    await page.getByText("Elsewhere").click();
    await expect.element(page.getByLabelText(name)).toHaveValue("2026-03-01");
  }
  expect(day()).toBe("2026-03-01");
});

test("a space typed into an address the app holds stays where it was typed", async () => {
  const [address, setAddress] = createSignal("");
  const [mail, setMail] = createSignal("");
  renderInApp(() => (
    <>
      <Input
        type="url"
        aria-label="Address"
        value={address()}
        onValueChange={(value) => setAddress(value)}
      />
      <Input
        type="email"
        aria-label="Mail"
        value={mail()}
        onValueChange={(value) => setMail(value)}
      />
    </>
  ));
  await page.getByLabelText("Address").click();
  await userEvent.keyboard("ab cd");
  await expect.element(page.getByLabelText("Address")).toHaveValue("ab cd");
  await page.getByLabelText("Mail").click();
  await userEvent.keyboard(" x@y.de");
  await expect.element(page.getByLabelText("Mail")).toHaveValue("x@y.de");
  expect(mail()).toBe("x@y.de");
  setAddress("https://ohm.de");
  await expect
    .element(page.getByLabelText("Address"))
    .toHaveValue("https://ohm.de");
});
