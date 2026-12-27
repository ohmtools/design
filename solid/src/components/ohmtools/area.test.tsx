import { captureArtifact } from "../../../test/capture";
import { render } from "@solidjs/testing-library";
import { Info } from "@lucide/solid";
import { createMemo, createSignal, flush } from "solid-js";
import { beforeEach, expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createArea } from "~/lib/ohmtools/open-state";
import { AppShell } from "./app-shell";
import { Area } from "./area";

const DIALOG = [1200, 800] as const;
const PAGE = [400, 800] as const;
beforeEach(() => page.viewport(...PAGE));

const row = (name: string) =>
  page
    .getByRole("navigation", { name: "Settings" })
    .getByRole("button", { name });
const region = (name: string) =>
  page.getByRole("region", { name, exact: true });
const button = (name: string) =>
  page.getByRole("button", { name, exact: true });
const change = (how: () => void) => {
  how();
  flush();
};

function show() {
  const settings = createArea<"general" | "constants" | "about" | "late">();
  const [language, setLanguage] = createSignal("English");
  const [constants, setConstants] = createSignal(true);
  function Late() {
    const text = createMemo(() => new Promise<string>(() => {}));
    return <p>{text()}</p>;
  }
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <Area
        {...settings.area}
        title="Settings"
        sections={[
          {
            value: "general",
            icon: Info,
            label: "General",
            note: language(),
            content: () => (
              <>
                <input aria-label="Name" />
                <p>The language is {language()}.</p>
              </>
            ),
          },
          ...(constants()
            ? [
                {
                  value: "constants" as const,
                  icon: Info,
                  label: "Constants",
                  content: () => <button type="button">Reset</button>,
                },
              ]
            : []),
          {
            value: "about",
            icon: Info,
            label: "About",
            content: () => (
              <input
                aria-label="Search"
                ref={(field) => queueMicrotask(() => field.focus())}
              />
            ),
          },
          { value: "late", icon: Info, label: "Late", content: () => <Late /> },
        ]}
      />
    </AppShell>
  ));
  return { settings, setLanguage, setConstants };
}

test("back in the list the row of the section just left has the focus", async () => {
  const { settings } = show();
  change(() => settings.show("constants"));
  await button("Back").click();
  await expect.element(row("Constants")).toHaveFocus();
});

test("whoever opens a section on a page hears where they are: what gets the focus has its name", async () => {
  const { settings } = show();
  change(() => settings.show());
  await row("Constants").click();
  await expect.element(region("Constants")).toBeVisible();
  await expect.poll(() => document.activeElement!.closest("nav")).toBeNull();
  await expect
    .element(page.elementLocator(document.activeElement!))
    .toHaveAccessibleName(/Constants/);
});

test("a section that focuses a field of its own as it opens keeps the focus there", async () => {
  const { settings } = show();
  change(() => settings.show());
  await row("About").click();
  await expect
    .element(page.getByRole("textbox", { name: "Search" }))
    .toHaveFocus();
});

test("without the section it shows a page is the list, a dialog shows the first section", async () => {
  const { settings, setConstants } = show();
  change(() => settings.show("constants"));
  await expect.element(region("Constants")).toBeVisible();
  change(() => setConstants(false));
  await expect.element(region("Settings")).toBeVisible();
  change(() => setConstants(true));
  await page.viewport(...DIALOG);
  change(() => settings.show("constants"));
  await expect
    .element(row("Constants"))
    .toHaveAttribute("aria-current", "page");
  change(() => setConstants(false));
  await expect.element(row("General")).toHaveAttribute("aria-current", "page");
});

test("a note that changes changes the list, the open section stays as it is, with what is typed and focused in it", async () => {
  const { settings, setLanguage } = show();
  change(() => settings.show("general"));
  const name = page.getByRole("textbox", { name: "Name" });
  await name.fill("Ada");
  const { artifact } = await captureArtifact(
    () => change(() => setLanguage("Deutsch")),
    {
      scenario: "another note",
    },
  );
  await expect
    .element(page.getByText("The language is Deutsch."))
    .toBeVisible();
  await expect.element(name).toHaveValue("Ada");
  await expect.element(name).toHaveFocus();
  expect(artifact).toHaveNoDiagnostics();
  await button("Back").click();
  await expect.element(row("General Deutsch")).toBeVisible();
});

test.each([
  ["a dialog", DIALOG, "Close"],
  ["a page", PAGE, "Back"],
])(
  "%s has its title and its way out while a section still loads",
  async (_, [width, height], wayOut) => {
    await page.viewport(width, height);
    const { settings } = show();
    change(() => settings.show("late"));
    await expect
      .element(page.getByRole("heading", { name: "Late" }))
      .toBeVisible();
    await button(wayOut).click();
    await expect
      .element(page.getByRole("heading", { name: "Late" }))
      .not.toBeInTheDocument();
  },
);

test("the head of the dialog is no second banner of the document", async () => {
  await page.viewport(...DIALOG);
  const { settings } = show();
  change(() => settings.show());
  await expect
    .element(page.getByRole("dialog", { name: "Settings" }))
    .toBeVisible();
  expect(page.getByRole("banner").elements()).toHaveLength(1);
});

test.each([
  ["a dialog", DIALOG],
  ["a page", PAGE],
])(
  "the keyboard reaches the end of a section in %s that is only text, and the focus is seen there",
  async (_, [width, height]) => {
    await page.viewport(width, height);
    render(() => (
      <AppShell locale="en" title="App" brand="App">
        <Area
          open
          onClose={() => {}}
          section="about"
          onSectionChange={() => {}}
          title="Settings"
          sections={[
            {
              value: "about",
              icon: Info,
              label: "About",
              content: () => <p class="h-500">Text</p>,
            },
          ]}
        />
      </AppShell>
    ));
    const section = () => document.querySelector("[data-section]")!;
    await expect.element(page.getByText("Text")).toBeVisible();
    for (let i = 0; i < 4 && document.activeElement !== section(); i++)
      await userEvent.tab();
    expect(document.activeElement).toBe(section());
    expect(getComputedStyle(section()).outlineStyle).toBe("solid");
    await userEvent.keyboard("{PageDown}");
    await expect.poll(() => section().scrollTop).toBeGreaterThan(100);
  },
);

test("a section with a long name stays within a phone's window with large text", async () => {
  await page.viewport(360, 740);
  document.documentElement.style.fontSize = "200%";
  onTestFinished(() => void (document.documentElement.style.fontSize = ""));
  const settings = createArea<"constants">();
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <Area
        {...settings.area}
        title="Settings"
        sections={[
          {
            value: "constants",
            icon: Info,
            label: "Physikalische Konstanten",
            content: () => (
              <button type="button" class="w-full">
                Reset
              </button>
            ),
          },
        ]}
      />
    </AppShell>
  ));
  change(() => settings.show("constants"));
  const inside = page.getByRole("button", { name: "Reset" });
  await expect.element(inside).toBeVisible();
  // It comes in from the side.
  await expect
    .poll(() => inside.element().getBoundingClientRect().right)
    .toBeLessThanOrEqual(360);
});
