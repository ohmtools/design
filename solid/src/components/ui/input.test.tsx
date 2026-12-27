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
