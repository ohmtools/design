import { captureArtifact } from "../../../test/capture";
import { render } from "@solidjs/testing-library";
import { createSignal, flush, onSettled, Show } from "solid-js";
import { beforeEach, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createPanels } from "~/lib/ohmtools/open-state";
import { toast } from "~/lib/ohmtools/toasts";
import { Button } from "~/components/ui/button";
import { AppShell } from "./app-shell";
import { Panel } from "./panel";

const WIDE = [1440, 900] as const;
const COMPACT = [834, 1194] as const;
const PHONE = [390, 844] as const;
beforeEach(async () => {
  localStorage.clear();
  await page.viewport(...WIDE);
});

const panel = (name: string) => page.getByRole("region", { name, exact: true });
const sheet = (name: string) => page.getByRole("dialog", { name, exact: true });
const widthOf = (one: { element: () => Element }) =>
  one.element().getBoundingClientRect().width;
const change = (how: () => void) => {
  how();
  flush();
};

/** One panel that shows two things in turn, as an app has it that knows only one place for them */
function showInTurn() {
  const [shown, setShown] = createSignal<"list" | "details">();
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <Panel
        open={shown() !== undefined}
        onClose={() => setShown(undefined)}
        title={shown() === "details" ? "Details" : "List"}
        storageKey={shown() === "details" ? "test.details" : "test.list"}
        width={
          shown() === "details"
            ? { min: 300, max: 600, initial: 500 }
            : { min: 200, max: 400, initial: 300 }
        }
      >
        <Show
          when={shown() === "details"}
          fallback={<input aria-label="Search" />}
        >
          <button type="button">Edit</button>
        </Show>
      </Panel>
    </AppShell>
  ));
  return setShown;
}

test("a column that shows something else in turn has that one's width and remembers both", async () => {
  const show = showInTurn();
  change(() => show("list"));
  await expect.element(panel("List")).toBeVisible();
  const column = panel("List").element();
  expect(widthOf(panel("List"))).toBe(300);
  await userEvent.click(page.getByRole("separator"));
  await userEvent.keyboard("{ArrowLeft}");
  const wider = widthOf(panel("List"));
  expect(wider).toBeGreaterThan(300);
  change(() => show("details"));
  expect(panel("Details").element()).toBe(column);
  expect(widthOf(panel("Details"))).toBe(500);
  expect(localStorage.getItem("test.list")).toBe(String(wider));
  expect(localStorage.getItem("test.details")).toBeNull();
  change(() => show("list"));
  expect(widthOf(panel("List"))).toBe(wider);
});

test("a column whose least width is over half the window is in it as a whole", async () => {
  await page.viewport(1024, 768);
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <p>Content</p>
      <Panel
        open
        onClose={() => {}}
        title="Map"
        storageKey="test.map"
        width={{ min: 560 }}
      >
        Text
      </Panel>
    </AppShell>
  ));
  await expect.element(panel("Map")).toBeVisible();
  const { left, right } = panel("Map").element().getBoundingClientRect();
  expect([left, right]).toEqual([464, 1024]);
  const text = page.getByText("Content").element().getBoundingClientRect();
  expect(text.right).toBe(left);
});

test("a sheet that shows something else in turn stays where it is: no two pass each other", async () => {
  await page.viewport(...COMPACT);
  const show = showInTurn();
  change(() => show("list"));
  await expect.element(sheet("List")).toBeVisible();
  const before = sheet("List").element();
  await Promise.all(before.getAnimations().map(({ finished }) => finished));
  change(() => show("details"));
  await expect.element(sheet("Details")).toBeVisible();
  expect(sheet("Details").element()).toBe(before);
  expect(before.getAnimations()).toEqual([]);
  expect(document.querySelectorAll("[role=dialog]")).toHaveLength(1);
});

test("two panels open from the start stand in the order the app names them", async () => {
  function App() {
    const panels = createPanels<"a" | "b">({ open: ["b", "a"], atMost: 2 });
    return (
      <AppShell locale="en" title="App" brand="App">
        <Panel {...panels.panel("a")} title="A" storageKey="test.a">
          Text
        </Panel>
        <Panel {...panels.panel("b")} title="B" storageKey="test.b">
          Text
        </Panel>
      </AppShell>
    );
  }
  await page.viewport(1920, 900);
  render(() => <App />);
  await expect.element(panel("A")).toBeVisible();
  const left = (name: string) =>
    panel(name).element().getBoundingClientRect().left;
  expect(left("B")).toBeLessThan(left("A"));
});

test("a column opens and closes without movement as long as a toast stands, which it would lie over", async () => {
  function App() {
    const panels = createPanels<"notes">();
    return (
      <AppShell
        locale="en"
        title="App"
        brand="App"
        actions={
          <Button {...panels.button("notes")} aria-label="Notes">
            N
          </Button>
        }
      >
        <Panel {...panels.panel("notes")} title="Notes" storageKey="test.notes">
          Text
        </Panel>
      </AppShell>
    );
  }
  render(() => <App />);
  const button = page.getByRole("button", { name: "Notes" }).element();
  const move = vi.spyOn(document, "startViewTransition");
  const press = () => change(() => (button as HTMLElement).click());
  const id = toast("Saved", { duration: Infinity });
  await expect.element(page.getByRole("listitem")).toBeVisible();
  press();
  await expect.element(panel("Notes")).toBeVisible();
  press();
  await expect.element(panel("Notes")).not.toBeInTheDocument();
  expect(move).not.toHaveBeenCalled();
  toast.dismiss(id);
  await expect.element(page.getByRole("listitem")).not.toBeInTheDocument();
  press();
  await expect.element(panel("Notes")).toBeVisible();
  expect(move).toHaveBeenCalledOnce();
});

test("the header's button of a panel shows whether it is open and gets the focus as it closes, also of one open from the start", async () => {
  await page.viewport(...PHONE);
  function App() {
    const panels = createPanels<"notes">({ open: ["notes"] });
    return (
      <AppShell
        locale="en"
        title="App"
        brand="App"
        actions={
          <Button {...panels.button("notes")} aria-label="Notes">
            N
          </Button>
        }
      >
        <Panel {...panels.panel("notes")} title="Notes" storageKey="test.notes">
          Text
        </Panel>
      </AppShell>
    );
  }
  render(() => <App />);
  const button = page.getByRole("button", { name: "Notes" });
  await expect.element(panel("Notes")).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await expect.element(button).toHaveFocus();
  await expect.element(button).toHaveAttribute("aria-pressed", "false");
  await button.click();
  await expect.element(panel("Notes")).toBeVisible();
  expect(document.querySelector("[aria-pressed]")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("a sub view that focuses or scrolls to something of its own keeps that", async () => {
  await page.viewport(...PHONE);
  const [sub, setSub] = createSignal(false);
  function Sub() {
    let field: HTMLInputElement | undefined;
    onSettled(() => field?.focus());
    return (
      <>
        <div class="h-[2000px] shrink-0" />
        <input ref={field} aria-label="Name" />
      </>
    );
  }
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <Panel
        open
        onClose={() => {}}
        onBack={sub() ? () => setSub(false) : undefined}
        title={sub() ? "Sub" : "Main"}
        storageKey="test.sub"
      >
        <Show
          when={sub()}
          fallback={<button onClick={() => setSub(true)}>Go in</button>}
        >
          <Sub />
        </Show>
      </Panel>
    </AppShell>
  ));
  await page.getByRole("button", { name: "Go in" }).click();
  await expect
    .element(page.getByRole("textbox", { name: "Name" }))
    .toHaveFocus();
  await expect
    .element(page.getByRole("textbox", { name: "Name" }))
    .toBeInViewport();
});

test("whoever goes into a sub view hears where they are: what gets the focus has its name", async () => {
  const [sub, setSub] = createSignal(false);
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <Panel
        open
        onClose={() => {}}
        onBack={sub() ? () => setSub(false) : undefined}
        title={sub() ? "Details" : "Main"}
        storageKey="test.sub"
      >
        <Show
          when={sub()}
          fallback={<button onClick={() => setSub(true)}>Go in</button>}
        >
          <button type="button">Edit</button>
        </Show>
      </Panel>
    </AppShell>
  ));
  const goIn = page.getByRole("button", { name: "Go in" });
  (goIn.element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(panel("Details")).toBeVisible();
  await expect
    .poll(() => panel("Details").element().contains(document.activeElement))
    .toBe(true);
  await expect
    .element(page.elementLocator(document.activeElement!))
    .toHaveAccessibleName(/Details/);
});

test("a step of the edge runs again only what shows the width", async () => {
  const show = showInTurn();
  change(() => show("list"));
  const edge = page.getByRole("separator", { name: "Sidebar width" });
  await expect.element(edge).toHaveAttribute("aria-valuenow", "300");
  (edge.element() as HTMLElement).focus();
  const { artifact } = await captureArtifact(
    () =>
      change(() =>
        edge
          .element()
          .dispatchEvent(
            new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }),
          ),
      ),
    { scenario: "resize" },
  );
  await expect.element(edge).not.toHaveAttribute("aria-valuenow", "300");
  expect(artifact).toHaveNoDiagnostics();
  expect(artifact).toStayWithinRerunBudget(8);
});

test("with text at 200 % on a tablet a panel over the page still shows its name beside two buttons", async () => {
  await page.viewport(...COMPACT);
  document.documentElement.style.fontSize = "32px";
  onTestFinished(() => {
    document.documentElement.style.removeProperty("font-size");
  });
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <Panel
        open
        onClose={() => {}}
        title="Notes"
        storageKey="test.notes"
        actions={["Load", "Save"].map((name) => (
          <Button variant="ghost" size="icon" aria-label={name}>
            +
          </Button>
        ))}
      >
        Text
      </Panel>
    </AppShell>
  ));
  const title = sheet("Notes").getByRole("heading", { name: "Notes" });
  await expect.element(title).toBeVisible();
  const { scrollWidth, clientWidth } = title.element();
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
});
