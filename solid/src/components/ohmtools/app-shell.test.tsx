import { captureArtifact } from "../../../test/capture";
import { render } from "@solidjs/testing-library";
import { createSignal, flush, For, Show } from "solid-js";
import { beforeEach, expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Button } from "~/components/ui/button";
import { lastUsed } from "~/lib/ohmtools/last-used";
import type { Locale } from "~/lib/ohmtools/words";
import { centeredToast, toast } from "~/lib/ohmtools/toasts";
import { AppShell } from "./app-shell";
import { Expand } from "./expand";
import { PopupDialog } from "./popup-dialog";
import { PopupPopover } from "./popup-popover";
import { ViewControls } from "./view-controls";
import { type View, Views } from "./views";
import { OWN_SCOPES } from "../../../test/own-scopes";

const WIDE = [1440, 900] as const;
const PHONE = [390, 844] as const;
beforeEach(async () => {
  await page.viewport(...WIDE);
});

const change = (how: () => void) => {
  how();
  flush();
};
const box = (one: { element: () => Element }) =>
  one.element().getBoundingClientRect();
const named = (...labels: string[]): View[] =>
  labels.map((label) => ({ value: label, label }));
const tab = (name: string) => page.getByRole("tab", { name, exact: true });

test("the shell's title and its toasts follow the app's language", async () => {
  const [locale, setLocale] = createSignal<Locale>("en");
  const german = () => locale() === "de";
  render(() => (
    <AppShell
      locale={locale()}
      title={german() ? "Stundenplan" : "Timetable"}
      brand={german() ? "Plan" : "Table"}
    >
      <p>Content</p>
    </AppShell>
  ));
  toast("Offline", { duration: Infinity });
  const close = (region: string, name: string) =>
    page.getByRole("region", { name: region }).getByRole("button", { name });
  await expect.element(close("Notifications", "Close")).toBeVisible();

  change(() => setLocale("de"));
  await expect
    .element(page.getByRole("heading", { level: 1 }))
    .toHaveTextContent("Stundenplan");
  await expect
    .element(page.getByRole("banner").getByText("Plan", { exact: true }))
    .toBeVisible();
  await userEvent.click(close("Meldungen", "Schließen"));
  await expect.element(page.getByText("Offline")).not.toBeInTheDocument();
});

test("with text at 200 % on a phone a toast's text stands in words beside or above its button", async () => {
  await page.viewport(360, 740);
  document.documentElement.style.fontSize = "32px";
  onTestFinished(() => {
    document.documentElement.style.removeProperty("font-size");
    toast.dismiss();
  });
  render(() => (
    <AppShell locale="de" title="App" brand="App" children={<p>Content</p>} />
  ));
  toast("Profil gelöscht.", {
    duration: Infinity,
    action: { label: "Rückgängig", onAction: () => {} },
  });
  const title = page.getByText("Profil gelöscht.");
  await expect.element(title).toBeVisible();
  const word = new Range();
  word.setStart(title.element().firstChild!, 0);
  word.setEnd(title.element().firstChild!, "Profil".length);
  // One line of its letters
  expect(word.getClientRects()).toHaveLength(1);
});

test("a message about the whole app stands in the middle of its edge", async () => {
  render(() => (
    <AppShell locale="en" title="App" brand="App" children={<p>Content</p>} />
  ));
  const above = centeredToast.top("Read only", { duration: Infinity });
  const below = centeredToast.bottom("Update ready", { duration: Infinity });
  const place = (text: string) =>
    box(page.getByRole("region").filter({ hasText: text }));
  await expect
    .element(page.getByRole("button", { name: "Close" }))
    .toHaveLength(2);
  expect(place("Read only").top).toBe(24);
  expect(place("Update ready").bottom).toBe(WIDE[1] - 24);
  for (const { left, width } of [place("Read only"), place("Update ready")])
    expect(left + width / 2).toBe(WIDE[0] / 2);
  centeredToast.top.dismiss(above);
  centeredToast.bottom.dismiss(below);
});

test("what an app writes is set in 14px, in the page and in a popup", async () => {
  const [open, setOpen] = createSignal<"popover" | "dialog">();
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <p>In the page</p>
      <PopupPopover
        title="Details"
        trigger={(trigger) => <button {...trigger}>Details</button>}
        open={open() === "popover"}
        onOpenChange={() => {}}
      >
        <p>In the popover</p>
      </PopupPopover>
      <PopupDialog title="New" open={open() === "dialog"}>
        <p>In the dialog</p>
      </PopupDialog>
    </AppShell>
  ));
  const size = async (text: string) => {
    await expect.element(page.getByText(text)).toBeVisible();
    return getComputedStyle(page.getByText(text).element()).fontSize;
  };
  expect(await size("In the page")).toBe("14px");
  change(() => setOpen("popover"));
  expect(await size("In the popover")).toBe("14px");
  change(() => setOpen("dialog"));
  expect(await size("In the dialog")).toBe("14px");
});

function showViews(first: View[]) {
  const [views, setViews] = createSignal(first);
  const [view, setView] = createSignal(first[0]!.value);
  const [controls, setControls] = createSignal(false);
  const [follows, setFollows] = createSignal(true);
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <Views
        label="Views"
        views={views()}
        value={view()}
        onValueChange={(view) => follows() && setView(view)}
      />
      <Show when={controls()}>
        <ViewControls>
          <button type="button">Today</button>
        </ViewControls>
      </Show>
      <p>{view()} view</p>
    </AppShell>
  ));
  return {
    setViews: (...views: View[]) => change(() => setViews(views)),
    setView: (view: string) => change(() => setView(view)),
    setControls: (shown: boolean) => change(() => setControls(shown)),
    setFollows: (follows: boolean) => change(() => setFollows(follows)),
  };
}

/** Where the content comes in from */
const comesFrom = () => {
  const moves = document
    .querySelector("main")!
    .getAnimations()
    .map(({ effect }) =>
      String((effect as KeyframeEffect).getKeyframes()[0]!["transform"]),
    );
  return moves.at(-1);
};

test("views change their names, come and go, and the content comes in from the side of the new order", async () => {
  const app = showViews(named("Day", "Week", "Month"));
  app.setView("Month");
  expect(comesFrom()).toBe("translateX(48px)");

  const month = tab("Month").element();
  app.setViews({ value: "Month", label: "Monat" }, ...named("Year", "Day"));
  await expect.element(tab("Monat")).toHaveAttribute("aria-selected", "true");
  expect(tab("Monat").element()).toBe(month);
  expect(tab("Week").query()).toBeNull();

  app.setView("Day");
  expect(comesFrom()).toBe("translateX(48px)");
  app.setView("Year");
  expect(comesFrom()).toBe("translateX(-48px)");
});

test("a view the app refuses is not picked", async () => {
  const app = showViews(named("Day", "Week"));
  app.setFollows(false);
  await userEvent.click(tab("Week"));
  await expect.element(tab("Day")).toHaveAttribute("aria-selected", "true");
  await expect.element(page.getByText("Day view")).toBeVisible();
});

test("tabs that fit a phone's bar fill it, all grown alike", async () => {
  await page.viewport(...PHONE);
  showViews(named("Day", "All the weeks"));
  const list = box(page.getByRole("tablist"));
  expect(list.width).toBe(PHONE[0] - 32);
  const [first, last] = [box(tab("Day")), box(tab("All the weeks"))];
  expect(first.left - list.left).toBeCloseTo(3, 1);
  expect(list.right - last.right).toBeCloseTo(3, 1);
  const beside = (name: string) =>
    box(tab(name)).width - box(tab(name).getByText(name)).width;
  expect(beside("Day")).toBeCloseTo(beside("All the weeks"), 1);
});

test("on a short screen the view an app picks comes in sight, and a part of the one beside it, though one goes with it", async () => {
  await page.viewport(568, 320);
  const long = ["Overview", "Conductivity", "Junction", "Transistor", "Laser"];
  const app = showViews(named(...long, "Photodiode", "Solar cell"));
  /** Can its place be tapped there, in px from its start or, below 0, from its end? */
  const taps = (name: string, at: number) => {
    const { left, right, top } = box(tab(name));
    const there = document.elementFromPoint(
      (at < 0 ? right : left) + at,
      top + 9,
    );
    return tab(name).element().contains(there);
  };
  const isWhole = (name: string) => taps(name, 2) && taps(name, -2);
  await expect.poll(() => isWhole("Overview")).toBe(true);
  await expect.poll(() => taps("Solar cell", 2)).toBe(false);
  app.setView("Laser");
  await expect.poll(() => isWhole("Laser")).toBe(true);
  expect(taps("Photodiode", 10)).toBe(true);
  app.setView("Solar cell");
  await expect.poll(() => isWhole("Solar cell")).toBe(true);
  app.setViews(...named(...long, "Photodiode"));
  app.setView("Overview");
  await expect.poll(() => isWhole("Overview")).toBe(true);
});

test("on a short screen the first view an app picks comes in sight, too", async () => {
  await page.viewport(568, 320);
  const views = named(
    ...["Overview", "Conductivity", "Junction", "Transistor", "Laser"],
    ...["Photodiode", "Solar cell"],
  );
  const [view, setView] = createSignal("none yet");
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <Views
        label="Views"
        views={views}
        value={view()}
        onValueChange={setView}
      />
    </AppShell>
  ));
  await expect.element(tab("Overview")).toBeInViewport({ ratio: 1 });
  await expect.element(tab("Solar cell")).not.toBeInViewport();
  change(() => setView("Solar cell"));
  await expect
    .element(tab("Solar cell"), { timeout: 5000 })
    .toBeInViewport({ ratio: 1 });
});

test("a label that is an element is made once, not again with each pick", async () => {
  const [view, setView] = createSignal("all");
  const [german, setGerman] = createSignal(false);
  let made = 0;
  const Label = () => <span>{(made++, german() ? "Alle" : "All")}</span>;
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <Views
        label="Views"
        views={[
          { value: "all", label: () => <Label /> },
          { value: "one", label: view() === "one" ? "This" : "One" },
        ]}
        value={view()}
        onValueChange={setView}
      />
    </AppShell>
  ));
  await userEvent.click(tab("One"));
  await expect.element(tab("This")).toBeVisible();
  expect(made).toBe(1);
  change(() => setGerman(true));
  await expect.element(tab("Alle")).toBeVisible();
});

test("a closed app listens to nothing any more", async () => {
  const outside = document.body.appendChild(document.createElement("button"));
  const app = render(() => (
    <AppShell locale="en" title="App" brand="App" children={<p>App</p>} />
  ));
  outside.focus();
  expect(lastUsed()).toEqual([outside]);
  app.unmount();
  outside.blur();
  outside.focus();
  expect(lastUsed()).toEqual([]);
  outside.remove();
});

test("controls of a view join its tabs and leave with it, on a phone below them", async () => {
  await page.viewport(...PHONE);
  const app = showViews(named("Day", "Week"));
  const today = page.getByRole("button", { name: "Today" });
  const alone = box(page.getByRole("tablist"));
  app.setControls(true);
  await expect.element(today).toBeVisible();
  expect(box(today).top).toBeGreaterThan(box(page.getByRole("tablist")).bottom);
  await page.viewport(...WIDE);
  expect(box(today).left).toBeGreaterThan(box(page.getByRole("tablist")).right);
  await page.viewport(...PHONE);
  app.setControls(false);
  expect(today.query()).toBeNull();
  expect(box(page.getByRole("tablist"))).toEqual(alone);
});

test("an app without views has no bar, one that gets views does", async () => {
  await page.viewport(...PHONE);
  const [views, setViews] = createSignal(false);
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <Show when={views()}>
        <Views
          label="Views"
          views={named("Day", "Week")}
          value="Day"
          onValueChange={() => {}}
        />
      </Show>
      <p>Content</p>
    </AppShell>
  ));
  const bottom = () => box(page.getByRole("main")).bottom;
  expect(bottom()).toBe(PHONE[1]);
  change(() => setViews(true));
  expect(bottom()).toBeLessThan(PHONE[1] - 40);
  change(() => setViews(false));
  expect(bottom()).toBe(PHONE[1]);
});

test("what is unfolded stays as it is while the title changes, and is in the page only while open", async () => {
  const [title, setTitle] = createSignal("More");
  render(() => (
    <Expand title={title()} defaultOpen>
      <input aria-label="Room" />
    </Expand>
  ));
  const room = page.getByRole("textbox", { name: "Room" });
  await userEvent.fill(room, "101");
  change(() => setTitle("Mehr"));
  await expect.element(room).toHaveValue("101");
  await userEvent.click(page.getByRole("button", { name: "Mehr" }));
  await expect.element(room).not.toBeInTheDocument();
});

test("in a phone's bar the tabs are 40px high, for a finger", async () => {
  await page.viewport(...PHONE);
  showViews(named("Day", "Week"));
  expect(box(page.getByRole("tablist")).height).toBe(40);
});

test("picking a view makes nothing anew", async () => {
  showViews(named("Day", "Week", "Month"));
  const week = tab("Week").element() as HTMLElement;
  const { artifact } = await captureArtifact(() => week.click(), {
    scenario: "views-pick",
  });
  expect(tab("Week").element()).toBe(week);
  expect(artifact).toHaveNoDiagnostics();
  expect(artifact).toStayWithinRerunBudget(3, { scope: OWN_SCOPES });
});

test("F6 leads to the newest toast wherever it stands, back, and to the one before once that has gone", async () => {
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <button type="button">Page</button>
    </AppShell>
  ));
  const at = page.getByRole("button", { name: "Page" });
  await userEvent.click(at);
  (at.element() as HTMLElement).focus();
  const raise = (kind: typeof toast, title: string) =>
    kind(title, { duration: Infinity });
  const focused = () => document.activeElement?.textContent ?? "";
  raise(centeredToast.bottom, "Update");
  raise(centeredToast.top, "Offline");
  const newest = raise(toast, "Deleted");
  await expect.element(page.getByText("Deleted")).toBeVisible();

  const names = page
    .getByRole("region")
    .elements()
    .map((region) => region.ariaLabel);
  expect(new Set(names).size, names.join()).toBe(3);

  await userEvent.keyboard("{F6}");
  expect(focused()).toContain("Deleted");
  // A newer one elsewhere does not lock the way back.
  raise(centeredToast.top, "Online");
  await expect.element(page.getByText("Online")).toBeVisible();
  await userEvent.keyboard("{F6}");
  await expect.element(at).toHaveFocus();
  await userEvent.keyboard("{F6}");
  expect(focused()).toContain("Online");
  await userEvent.keyboard("{F6}");
  await expect.element(at).toHaveFocus();
  centeredToast.top.dismiss();
  toast.dismiss(newest);
  flush();
  await userEvent.keyboard("{F6}");
  expect(focused()).toContain("Update");
  centeredToast.bottom.dismiss();
});

test("F6 leads to the newest toast also when that came while another one was in use", async () => {
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <p>Text</p>
    </AppShell>
  ));
  toast("Update", {
    duration: Infinity,
    action: { label: "Look", dismiss: false, onAction: () => {} },
  });
  const look = page.getByRole("button", { name: "Look" });
  await userEvent.click(look);
  (look.element() as HTMLElement).focus();
  centeredToast.bottom("Offline", { duration: Infinity });
  await expect.element(page.getByText("Offline")).toBeVisible();
  await userEvent.click(page.getByText("Text"));
  await userEvent.keyboard("{F6}");
  await expect
    .poll(() => document.activeElement?.textContent)
    .toContain("Offline");
  centeredToast.bottom.dismiss();
  toast.dismiss();
});

test("with a font twice as large all buttons of the header can be scrolled to on a phone held sideways, too", async () => {
  onTestFinished(() => {
    document.documentElement.style.removeProperty("font-size");
  });
  document.documentElement.style.fontSize = "32px";
  await page.viewport(667, 375);
  render(() => (
    <AppShell
      locale="en"
      title="App"
      brand={<span class="truncate">Semiconductors</span>}
      actions={
        <For each={["Language", "Ruler", "Map", "Guide", "Settings"]}>
          {(name) => <Button size="icon" aria-label={name} />}
        </For>
      }
    >
      <p>Text</p>
    </AppShell>
  ));
  const settings = page.getByRole("button", { name: "Settings" });
  await expect.element(settings).toBeInTheDocument();
  settings.element().scrollIntoView({ block: "nearest", inline: "nearest" });
  expect(Math.round(box(settings).right)).toBeLessThanOrEqual(667);
});

test("F6 leads back from a toast also if that closed the popover it was pressed in", async () => {
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <PopupPopover
        title="Rows"
        trigger={(trigger) => <Button {...trigger}>Open</Button>}
      >
        <Button>Inside</Button>
      </PopupPopover>
    </AppShell>
  ));
  onTestFinished(() => toast.dismiss());
  const named = (name: string) =>
    page.getByRole("button", { name, exact: true });
  toast("Offline", { duration: Infinity });
  await expect.element(page.getByText("Offline")).toBeVisible();
  await named("Open").click();
  await expect.element(named("Inside")).toHaveFocus();
  await userEvent.keyboard("{F6}");
  await expect
    .poll(() => document.activeElement?.textContent)
    .toContain("Offline");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await userEvent.keyboard("{F6}");
  await expect.element(named("Open")).toHaveFocus();
});

test("without motion the focus is not lost either as a toast goes whose action is pressed after F6 closed a popover", async () => {
  // As `prefers-reduced-motion` does it: the toast goes at once.
  const still = document.head.appendChild(document.createElement("style"));
  still.textContent = "* { transition: none !important }";
  onTestFinished(() => still.remove());
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <PopupPopover
        title="Rows"
        trigger={(trigger) => <Button {...trigger}>Open</Button>}
      >
        <Button>Inside</Button>
      </PopupPopover>
    </AppShell>
  ));
  onTestFinished(() => toast.dismiss());
  const named = (name: string) =>
    page.getByRole("button", { name, exact: true });
  toast("Deleted", {
    duration: Infinity,
    action: { label: "Undo", onAction: () => {} },
  });
  await expect.element(named("Undo")).toBeVisible();
  await named("Open").click();
  await expect.element(named("Inside")).toHaveFocus();
  await userEvent.keyboard("{F6}");
  await expect
    .poll(() => document.activeElement?.textContent)
    .toContain("Deleted");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await userEvent.keyboard("{Tab}");
  await expect.element(named("Undo")).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByText("Deleted")).not.toBeInTheDocument();
  await expect.element(named("Open")).toHaveFocus();
});

test("a phone's drawer that opens under several toasts is covered by none of them", async () => {
  await page.viewport(...PHONE);
  const [open, setOpen] = createSignal(false);
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <PopupDialog open={open()} title="Entry" onCancel={() => setOpen(false)}>
        <div class="h-300 shrink-0">A long form</div>
      </PopupDialog>
    </AppShell>
  ));
  onTestFinished(() => toast.dismiss());
  for (const text of ["One", "Two", "Three"])
    toast(text, { duration: Infinity });
  await expect.element(page.getByText("One", { exact: true })).toBeVisible();
  change(() => setOpen(true));
  const drawer = page.getByRole("dialog");
  await expect.element(drawer).toBeVisible();
  await expect.poll(() => box(drawer).bottom).toBe(PHONE[1]);
  const lowest = () =>
    Math.max(
      ...[...document.querySelectorAll("[data-slot=toast-region] li")].map(
        (one) => one.getBoundingClientRect().bottom,
      ),
    );
  await expect.poll(lowest).toBeLessThanOrEqual(box(drawer).top);
});

test("a toast that has no room does not flash up each time a low window changes its size", async () => {
  await page.viewport(360, 230);
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <p>Text</p>
    </AppShell>
  ));
  onTestFinished(() => toast.dismiss());
  for (const text of ["One", "Two", "Three"])
    toast(text, { duration: Infinity });
  const waiting = page.getByText("One", { exact: true });
  await expect.element(page.getByText("Three", { exact: true })).toBeVisible();
  await expect.element(waiting).not.toBeInTheDocument();
  let flashes = 0;
  const changes = new MutationObserver((records) => {
    for (const { addedNodes } of records)
      for (const one of addedNodes)
        if (one instanceof Element && one.matches("li")) flashes++;
  });
  changes.observe(document.body, { childList: true, subtree: true });
  onTestFinished(() => changes.disconnect());
  await page.viewport(361, 230);
  await new Promise((done) => setTimeout(done, 500));
  await expect.element(waiting).not.toBeInTheDocument();
  expect(flashes).toBe(0);
});
