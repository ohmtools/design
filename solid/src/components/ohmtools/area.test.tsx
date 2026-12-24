import { captureArtifact } from "@solidjs/diagnostics";
import { render } from "@solidjs/testing-library";
import { Info } from "@lucide/solid";
import { createSignal, flush, Show } from "solid-js";
import { beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { createArea } from "~/lib/ohmtools/open-state";
import { AppShell } from "./app-shell";
import { Area, AreaSection } from "./area";

const DIALOG = [1200, 800] as const;
const PAGE = [400, 800] as const;
beforeEach(() => page.viewport(...PAGE));

const row = (name: string) =>
  page.getByRole("navigation", { name: "Settings" }).getByRole("button", { name });
const region = (name: string) => page.getByRole("region", { name, exact: true });
const button = (name: string) => page.getByRole("button", { name, exact: true });

function show() {
  const state = createArea<"general" | "constants" | "about">();
  const [value, setValue] = createSignal("English");
  const [constants, setConstants] = createSignal(true);
  render(() => (
    <AppShell title="App" brand="App">
      <Area state={state} title="Settings">
        <AreaSection key="general" icon={Info} label="General" value={value()}>
          <input aria-label="Name" />
        </AreaSection>
        <Show when={constants()}>
          <AreaSection key="constants" icon={Info} label="Constants">
            <button type="button">Reset</button>
          </AreaSection>
        </Show>
        <AreaSection key="about" icon={Info} label="About">
          <input aria-label="Search" ref={(field) => queueMicrotask(() => field.focus())} />
        </AreaSection>
      </Area>
    </AppShell>
  ));
  const change = (how: () => void) => {
    how();
    flush();
  };
  return { state, setValue, setConstants, change };
}

test("back in the list the row of the section just left has the focus", async () => {
  const { state, change } = show();
  change(() => state.show("constants"));
  await button("Back").click();
  await expect.element(row("Constants")).toHaveFocus();
});

test("a section that focuses a field of its own as it opens keeps the focus there", async () => {
  const { state, change } = show();
  change(() => state.show());
  await row("About").click();
  await expect.element(page.getByRole("textbox", { name: "Search" })).toHaveFocus();
});

test("without the section it shows a page is the list, a dialog shows the first section", async () => {
  const { state, setConstants, change } = show();
  change(() => state.show("constants"));
  await expect.element(region("Constants")).toBeVisible();
  change(() => setConstants(false));
  await expect.element(region("Settings")).toBeVisible();
  change(() => setConstants(true));
  await page.viewport(...DIALOG);
  change(() => state.show("constants"));
  await expect.element(row("Constants")).toHaveAttribute("aria-current", "page");
  change(() => setConstants(false));
  await expect.element(row("General")).toHaveAttribute("aria-current", "page");
});

test("what is set now changes in the list alone", async () => {
  const { state, setValue, change } = show();
  change(() => state.show());
  await expect.element(row("General English")).toBeVisible();
  const { artifact } = await captureArtifact(() => change(() => setValue("Deutsch")), {
    scenario: "another value",
  });
  await expect.element(row("General Deutsch")).toBeVisible();
  expect(artifact).toHaveNoDiagnostics();
  expect(artifact).toStayWithinRerunBudget(2);
});
