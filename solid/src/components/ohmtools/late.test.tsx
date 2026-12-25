import { createSignal, flush } from "solid-js";
import { beforeEach, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { Button } from "~/components/ui/button";
import { late } from "~/lib/ohmtools/late";
import { IconButton } from "./icon-button";
import { PageEditor } from "./page-editor";
import { PopupItem, PopupMenu } from "./popup-menu";
import { PopupPopover } from "./popup-popover";
import { PopupSelect } from "./popup-select";
import { renderInApp } from "../../../test/render-in-app";

/** The code of all of them comes when a test says so. */
const [arrived, setArrived] = vi.hoisted(() => {
  const state = {
    set: (() => {}) as (now: boolean) => void,
    get: () => true as boolean,
  };
  return [state, (now: boolean) => state.set(now)] as const;
});

vi.mock("~/lib/ohmtools/late", async (original) => {
  const { late, everythingLate } =
    await original<typeof import("~/lib/ohmtools/late")>();
  const [there, setThere] = createSignal(true, { ownedWrite: true });
  Object.assign(arrived, { get: there, set: setThere });
  return {
    everythingLate,
    late: (load: Parameters<typeof late>[0]) => {
      const parts = late(load);
      return () => (parts(), there() ? parts() : undefined);
    },
  };
});

beforeEach(async () => {
  await page.viewport(1200, 800);
  setArrived(false);
});

const arrive = () => {
  setArrived(true);
  flush();
};

const KINDS = {
  menu: () => (
    <PopupMenu
      title="Things"
      trigger={(trigger) => <Button {...trigger}>Open</Button>}
    >
      <PopupItem onSelect={() => {}}>Entry</PopupItem>
    </PopupMenu>
  ),
  popover: () => (
    <PopupPopover
      title="Things"
      trigger={(trigger) => <Button {...trigger}>Open</Button>}
    >
      <p>Entry</p>
    </PopupPopover>
  ),
  "popover at an icon button": () => (
    <PopupPopover
      title="Things"
      trigger={(trigger) => (
        <IconButton {...trigger} name="Open">
          O
        </IconButton>
      )}
    >
      <p>Entry</p>
    </PopupPopover>
  ),
  select: () => (
    <PopupSelect
      title="Open"
      value={undefined}
      onValueChange={() => {}}
      options={[{ value: "entry", label: "Entry" }]}
    />
  ),
  "page editor": () => (
    <PageEditor title="Things" summary="Summary" fits={false}>
      <p>Entry</p>
    </PageEditor>
  ),
};
const nameOf = (kind: string) => (kind === "page editor" ? "Edit" : "Open");
const control = (kind: string) =>
  page.getByRole(kind === "select" ? "combobox" : "button", {
    name: nameOf(kind),
    exact: true,
  });

test.each(Object.entries(KINDS))(
  "%s: its button stands before its code, and stays the same element",
  async (kind, show) => {
    renderInApp(() => <div class="p-24">{show()}</div>);
    const before = control(kind).element() as HTMLElement;
    expect(before.ariaExpanded).toBe("false");
    expect(before.ariaHasPopup).toBe(
      { menu: "menu", select: "listbox" }[kind] ?? "dialog",
    );
    before.focus();
    arrive();
    expect(control(kind).element()).toBe(before);
    expect(document.activeElement).toBe(before);
    expect(before.ariaExpanded).toBe("false");
    await control(kind).click();
    await expect
      .element(page.getByText("Entry", { exact: true }))
      .toBeVisible();
    expect(before.ariaExpanded).toBe("true");
  },
);

test.each(Object.entries(KINDS))(
  "%s: a press before its code is there opens it then",
  async (kind, show) => {
    renderInApp(() => <div class="p-24">{show()}</div>);
    await control(kind).click();
    await expect
      .element(page.getByText("Entry", { exact: true }))
      .not.toBeInTheDocument();
    arrive();
    await expect
      .element(page.getByText("Entry", { exact: true }))
      .toBeVisible();
    await expect.poll(() => control(kind).element().ariaExpanded).toBe("true");
  },
);

test("an icon button does what it is for before and after its tooltip comes", async () => {
  const onClick = vi.fn();
  const ref = vi.fn();
  renderInApp(() => (
    <IconButton name="Swap" onClick={onClick} ref={ref}>
      S
    </IconButton>
  ));
  const swap = page.getByRole("button", { name: "Swap" });
  await swap.click();
  expect(onClick).toHaveBeenCalledTimes(1);
  arrive();
  await swap.click();
  expect(onClick).toHaveBeenCalledTimes(2);
  expect(ref).toHaveBeenCalledWith(swap.element());
});

test("without a connection the code is asked for again", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout"] });
  try {
    const load = vi.fn(async () => ({ part: "there" }));
    load.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const parts = late(load);
    setArrived(true);
    expect(parts()).toBeUndefined();
    await vi.advanceTimersByTimeAsync(100);
    await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    await vi.advanceTimersByTimeAsync(2000);
    await vi.waitFor(() => expect(parts()).toEqual({ part: "there" }));
  } finally {
    vi.useRealTimers();
  }
});
