import { render } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, Show } from "solid-js";
import { beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { Button } from "~/components/ui/button";
import { AppShell } from "./app-shell";
import { Page } from "./page";
import { Panel } from "./panel";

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
const expectFocusedContent = () =>
  expect
    .poll(() => {
      const now = document.activeElement!;
      return [now.tagName, getComputedStyle(now).overflowY];
    })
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
