import { render } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, flush, For, Show } from "solid-js";
import { beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Button } from "~/components/ui/button";
import { Slider } from "~/components/ui/slider";
import { Table, TableBody, TableCell, TableRow } from "~/components/ui/table";
import { AppShell } from "./app-shell";
import { Page } from "./page";
import { PageEditor } from "./page-editor";
import { Panel } from "./panel";
import { PopupItem, PopupMenu } from "./popup-menu";

const WIDE = [1440, 900] as const;
const PHONE = [390, 844] as const;
beforeEach(async () => {
  await page.viewport(...PHONE);
});

const button = (name: string) =>
  page.getByRole("button", { name, exact: true });
const region = (name: string) =>
  page.getByRole("region", { name, exact: true });
const lines = () => (
  <For each={Array.from({ length: 60 }, (_, i) => i)}>{(i) => <p>{i}</p>}</For>
);
const inShell = (children: () => JSX.Element) =>
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      {children()}
    </AppShell>
  ));

test.each(["page", "panel"])(
  "a %s has its title and its way out while its content is on its way",
  async (kind) => {
    const [open, setOpen] = createSignal(true);
    let arrive!: (text: string) => void;
    const text = new Promise<string>((resolve) => (arrive = resolve));
    function Late() {
      const late = createMemo(() => text);
      return <p>{late()}</p>;
    }
    const props = { title: "Notes", onClose: () => setOpen(false) };
    inShell(() =>
      kind === "page" ? (
        <Page {...props} open={open()} children={<Late />} />
      ) : (
        <Panel
          {...props}
          open={open()}
          storageKey="test.late"
          children={<Late />}
        />
      ),
    );
    await expect
      .element(region("Notes").getByRole("heading", { name: "Notes" }))
      .toBeVisible();
    expect(region("Notes").element()).not.toHaveTextContent("Here");
    arrive("Here");
    await expect.element(region("Notes").getByText("Here")).toBeVisible();
    await button("Back").click();
    await expect.element(region("Notes")).not.toBeInTheDocument();
  },
);

/** What scrolls in the open page or panel has the focus, so that the arrow keys scroll it. */
const expectFocusedContent = (options?: { timeout: number }) =>
  expect
    .poll(() => {
      const now = document.activeElement!;
      return [now.tagName, getComputedStyle(now).overflowY];
    }, options)
    .toEqual(["DIV", "auto"]);

test("a view that takes the focused control along leaves the focus on the content, two levels deep, too", async () => {
  const [depth, setDepth] = createSignal(0);
  inShell(() => (
    <Page
      open
      title={["Groups", "Group", "Member"][depth()]!}
      onClose={() => {}}
      onBack={depth() > 0 ? () => setDepth(depth() - 1) : undefined}
    >
      <Show when={depth() < 2} fallback={<p>Nothing to press</p>}>
        <Show
          when={depth() === 0}
          fallback={<Button onClick={() => setDepth(2)}>To the member</Button>}
        >
          <Button onClick={() => setDepth(1)}>To the group</Button>
        </Show>
      </Show>
    </Page>
  ));
  await button("To the group").click();
  await expectFocusedContent();
  await button("To the member").click();
  await expectFocusedContent();
});

test.fails(
  "beside a closed editor, too, a button that goes as it is pressed leaves the focus on the content",
  async () => {
    const [draft, setDraft] = createSignal(true);
    inShell(() => (
      <Page open title="Notes" onClose={() => {}}>
        <PageEditor title="Name" summary="Ada">
          <input aria-label="Name" />
        </PageEditor>
        <Show when={draft()}>
          <Button onClick={() => setDraft(false)}>Discard</Button>
        </Show>
      </Page>
    ));
    await button("Discard").click();
    await expectFocusedContent({ timeout: 1000 });
  },
);

test("what a panel shows in turn begins at its beginning, with the focus of what it replaces", async () => {
  await page.viewport(...WIDE);
  const [details, setDetails] = createSignal(false);
  inShell(() => (
    <Panel
      open
      title={details() ? "Details" : "List"}
      storageKey={details() ? "test.details" : "test.list"}
      onClose={() => {}}
    >
      <Show when={!details()} fallback={lines()}>
        {lines()}
        <Button onClick={() => setDetails(true)}>To the details</Button>
      </Show>
    </Panel>
  ));
  await button("To the details").click();
  await expect.element(region("Details")).toBeVisible();
  await expectFocusedContent();
  expect(document.activeElement!.scrollTop).toBe(0);
});

/** Tab goes once round everything. Where does it stop? What scrolls moves its text under the keys. */
async function goRound() {
  const stops: string[] = [];
  for (let i = 0; i < 6; i++) {
    await userEvent.tab();
    const now = document.activeElement!;
    const isText = now.matches("[data-text-stop]");
    const name = (!isText && now.ariaLabel) || now.tagName;
    if (stops.includes(name)) break;
    stops.push(name);
    if (name !== "DIV") continue;
    const text = page.getByText("0", { exact: true }).element();
    const top = () => text.getBoundingClientRect().top;
    const before = top();
    await userEvent.keyboard("{PageDown}");
    await expect.poll(top).toBeLessThan(before - 100);
  }
  return stops;
}

test.each<[string, readonly [number, number]]>([
  ["page", PHONE],
  ["panel", PHONE],
  ["sheet", [800, 900]],
  ["column", WIDE],
])(
  "the keyboard reaches all of a long text in a %s; its first focus stays, and beside a control there is no stop more",
  async (kind, size) => {
    await page.viewport(...size);
    const [hasButton, setHasButton] = createSignal(false);
    const content = () => (
      <>
        {lines()}
        <Show when={hasButton()}>
          <Button>More</Button>
        </Show>
      </>
    );
    const props = { open: true, title: "Notes", onClose: () => {} };
    inShell(() =>
      kind === "page" ? (
        <Page {...props}>{content()}</Page>
      ) : (
        <Panel {...props} storageKey="test.text">
          {content()}
        </Panel>
      ),
    );
    await expect.element(page.getByText("0", { exact: true })).toBeVisible();
    if (kind !== "column")
      await expect
        .poll(() => document.activeElement?.ariaLabel)
        .toBe(kind === "sheet" ? "Close" : "Notes");
    expect(await goRound()).toContain("DIV");

    setHasButton(true);
    flush();
    await userEvent.tab();
    expect(await goRound()).not.toContain("DIV");
  },
);

test("the keyboard reaches all of a table wider than its place", async () => {
  inShell(() => (
    <>
      <Button>Before</Button>
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>
              {"Quite a lot of text in one line ".repeat(9)}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </>
  ));
  const scroller = page.getByRole("table").element().parentElement!;
  expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth);
  (button("Before").element() as HTMLElement).focus();
  await userEvent.keyboard("{Tab}{ArrowRight}{ArrowRight}");
  await expect.poll(() => scroller.scrollLeft).toBeGreaterThan(0);
});

test("a page opened in the place of another gives the focus back to what opened the first, however much was used in there", async () => {
  const [open, setOpen] = createSignal<"settings" | "help">();
  const close = () => setOpen(undefined);
  inShell(() => (
    <>
      <Button onClick={() => setOpen("settings")}>Set</Button>
      <Page open={open() === "settings"} title="Settings" onClose={close}>
        <For each={["1", "2", "3", "4", "5", "6", "7"]}>
          {(name) => <Button>{name}</Button>}
        </For>
        <Button onClick={() => setOpen("help")}>Read the help</Button>
      </Page>
      <Page open={open() === "help"} title="Help" onClose={close}>
        <p>How it works</p>
      </Page>
    </>
  ));
  (button("Set").element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(region("Settings")).toHaveFocus();
  // The arrow and the eight buttons
  for (let i = 0; i < 9; i++) await userEvent.keyboard("{Tab}");
  await expect.element(button("Read the help")).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect.element(region("Help")).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.element(region("Help")).not.toBeInTheDocument();
  await expect.element(button("Set")).toHaveFocus();
});

test.each(["page", "panel", "editor"])(
  "a slider that comes first in a %s is there as a whole, not cut off under the title",
  async (kind) => {
    await page.viewport(834, 1194);
    const props = { open: true, onClose: () => {}, title: "Values" };
    const slider = () => (
      <Slider
        aria-label="Time"
        min={0}
        max={1}
        step={0.5}
        defaultValue={0.5}
        format={(value) => `t = ${value} T`}
      />
    );
    inShell(() =>
      kind === "page" ? (
        <Page {...props}>{slider()}</Page>
      ) : kind === "panel" ? (
        <Panel {...props} storageKey="test.values">
          {slider()}
        </Panel>
      ) : (
        <PageEditor title="Values" summary="t = 0.5 T">
          {slider()}
        </PageEditor>
      ),
    );
    if (kind === "editor") await button("Edit").click();
    const thumb = page.getByRole("slider", { name: "Time" });
    await expect.element(thumb).toBeVisible();
    const isWhole = () => {
      const round = thumb.element().closest("[data-slot=slider-thumb]")!;
      const { left, top, width } = round.getBoundingClientRect();
      const hit = document.elementFromPoint(left + width / 2, top + 1);
      return round.contains(hit);
    };
    await expect.poll(isWhole).toBe(true);
  },
);

test("a page opened from a menu's drawer keeps the header under it out of reach, as one opened by a button does", async () => {
  const [open, setOpen] = createSignal(false);
  render(() => (
    <AppShell
      locale="en"
      title="App"
      brand="App"
      actions={<Button>Search</Button>}
    >
      <PopupMenu
        title="More"
        trigger={(trigger) => <Button {...trigger}>More</Button>}
      >
        <PopupItem onSelect={() => setOpen(true)}>Help</PopupItem>
      </PopupMenu>
      <Page open={open()} onClose={() => setOpen(false)} title="Help">
        <p>Text</p>
      </Page>
    </AppShell>
  ));
  const search = button("Search").element() as HTMLElement;
  (button("More").element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect
    .element(page.getByRole("menuitem", { name: "Help" }))
    .toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect.element(region("Help")).toBeVisible();
  await expect.element(page.getByRole("menu")).not.toBeInTheDocument();
  search.focus();
  expect(document.activeElement).not.toBe(search);
});
