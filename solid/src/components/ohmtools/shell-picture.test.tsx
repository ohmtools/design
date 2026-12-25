import { Settings } from "@lucide/solid";
import { render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeAll, expect, test } from "vitest";
import { page } from "vitest/browser";
import { Button } from "~/components/ui/button";
import { AppShell } from "./app-shell";
import { IconButton } from "./icon-button";
import { PictureText, ShellPicture } from "./shell-picture";
import { ViewControls, Views } from "./views";

const picture = () => (
  <ShellPicture
    brand="Plan"
    actions={
      <Button variant="ghost" size="icon">
        <Settings />
      </Button>
    }
    views={[
      { value: "week", label: () => <PictureText de="Woche" en="Week" /> },
      { value: "day", label: "Tag" },
    ]}
    controls={<Button class="-order-1">Heute</Button>}
  >
    <p>Inhalt</p>
  </ShellPicture>
);

const app = () => (
  <AppShell
    locale="de"
    title="Plan"
    brand="Plan"
    actions={
      <IconButton name="Einstellungen" variant="ghost">
        <Settings />
      </IconButton>
    }
  >
    <Views
      label="Ansicht"
      views={[
        { value: "week", label: "Woche" },
        { value: "day", label: "Tag" },
      ]}
      value="week"
      onValueChange={() => {}}
    />
    <ViewControls>
      <Button class="-order-1">Heute</Button>
    </ViewControls>
    <p>Inhalt</p>
  </AppShell>
);

// Coming between two measurements it would move every word.
beforeAll(() => document.fonts.load('1rem "Geist Variable"'));

afterEach(() => {
  document.documentElement.lang = "en";
});

/** Where the words, the icon and the lines are */
const places = () =>
  [...document.querySelectorAll("svg, button, main, main p, [role=tablist], header > div")]
    .map((one) => one.getBoundingClientRect())
    .filter(({ width }) => width)
    .map(({ x, y, width, height }) => [x, y, width, height]);

test.each([
  ["phone", 390, 844],
  ["compact", 800, 700],
  ["wide", 1440, 900],
  ["short", 740, 360],
])("the app takes the place of the picture and nothing moves, %s", async (_, width, height) => {
  document.documentElement.lang = "de";
  await page.viewport(width, height);
  render(picture);
  const before = places();
  expect(before.length).toBeGreaterThan(8);
  render(app);
  flush();
  expect(document.querySelector("[data-shell-picture]")).toBeNull();
  await expect.poll(places).toEqual(before);
});

test("the picture speaks the language of the page", async () => {
  render(picture);
  const word = (text: string) => page.getByText(text, { exact: true });
  await expect.element(word("Week")).toBeVisible();
  await expect.element(word("Woche")).not.toBeVisible();
  document.documentElement.lang = "de";
  await expect.element(word("Woche")).toBeVisible();
  await expect.element(word("Week")).not.toBeVisible();
});

test("nobody can use the picture or hears of it", async () => {
  render(picture);
  await expect.element(page.getByRole("tab")).not.toBeInTheDocument();
  document.querySelector<HTMLElement>("[data-shell-picture] button")!.focus();
  expect(document.activeElement).toBe(document.body);
});
