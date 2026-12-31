import { createSignal, flush, For } from "solid-js";
import { beforeEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Button } from "~/components/ui/button";
import { late } from "~/lib/ohmtools/late";
import { IconButton } from "./icon-button";
import { PageEditor } from "./page-editor";
import { PopupChoice, PopupItem, PopupMenu, PopupOption } from "./popup-menu";
import { PopupDialog } from "./popup-dialog";
import { PopupPopover } from "./popup-popover";
import { PopupQuestion } from "./popup-question";
import { PopupSelect } from "./popup-select";
import type { PopupTrigger } from "./popup-trigger";
import { captureArtifact } from "../../../test/capture";
import { renderInApp } from "../../../test/render-in-app";

/** The code of all of them comes when a test says so. */
const [arrived, setArrived] = vi.hoisted(() => {
  const state = {
    set: (() => {}) as (now: boolean) => void,
    get: () => true as boolean,
    /** Its code stays away longer: a part of the name of its file */
    hold: (() => {}) as (part: string | undefined) => void,
  };
  return [state, (now: boolean) => state.set(now)] as const;
});

vi.mock("~/lib/ohmtools/late", async (original) => {
  const { late, everythingLate } =
    await original<typeof import("~/lib/ohmtools/late")>();
  const [there, setThere] = createSignal(true, { ownedWrite: true });
  const [held, hold] = createSignal<string>();
  Object.assign(arrived, { get: there, set: setThere, hold });
  return {
    everythingLate,
    late: (load: Parameters<typeof late>[0]) => {
      const parts = late(load);
      const isHeld = () => held() !== undefined && `${load}`.includes(held()!);
      return () => (parts(), there() && !isHeld() ? parts() : undefined);
    },
  };
});

beforeEach(async () => {
  await page.viewport(1200, 800);
  setArrived(false);
  arrived.hold(undefined);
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

test.each(
  Object.entries(KINDS).flatMap(([kind, show]) => [
    [kind, "a click", show] as const,
    [kind, "a key", show] as const,
  ]),
)("%s: %s before its code is there opens it then", async (kind, by, show) => {
  renderInApp(() => <div class="p-24">{show()}</div>);
  if (by === "a click") await control(kind).click();
  else {
    (control(kind).element() as HTMLElement).focus();
    await userEvent.keyboard("{Enter}");
  }
  await expect
    .element(page.getByText("Entry", { exact: true }))
    .not.toBeInTheDocument();
  arrive();
  await expect.element(page.getByText("Entry", { exact: true })).toBeVisible();
  await expect.poll(() => control(kind).element().ariaExpanded).toBe("true");
  const popup = () => page.getByText("Entry", { exact: true }).element();
  await expect
    .poll(() =>
      popup().closest("[data-popup]")!.contains(document.activeElement),
    )
    .toBe(true);
});

test.each(Object.entries(KINDS))(
  "%s: a second click before its code is there does not take the first back",
  async (kind, show) => {
    renderInApp(() => <div class="p-24">{show()}</div>);
    await control(kind).click();
    await control(kind).click();
    arrive();
    await expect
      .element(page.getByText("Entry", { exact: true }), { timeout: 1000 })
      .toBeVisible();
  },
);

test("a popover beside what a key has pressed before its code is there has the focus, after a mouse it has not", async () => {
  const [open, setOpen] = createSignal(false);
  renderInApp(() => {
    let pressed!: HTMLButtonElement;
    return (
      <div class="p-24">
        <Button ref={pressed} onClick={() => setOpen(true)}>
          Open
        </Button>
        <PopupPopover
          open={open()}
          onOpenChange={setOpen}
          anchor={pressed}
          title="Things"
        >
          <Button>Entry</Button>
        </PopupPopover>
      </div>
    );
  });
  const opener = page.getByRole("button", { name: "Open" });
  const entry = page.getByRole("button", { name: "Entry" });
  (opener.element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  arrive();
  await expect.element(entry).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.element(entry).not.toBeInTheDocument();
  setArrived(false);
  await opener.click();
  arrive();
  await expect.element(entry).toBeVisible();
  await new Promise(requestAnimationFrame);
  expect(entry.element().contains(document.activeElement)).toBe(false);
});

test.each([390, 1200])(
  "a menu pressed before its code is there opens at the picked entry, on %i px",
  async (width) => {
    await page.viewport(width, 800);
    renderInApp(() => (
      <PopupMenu
        title="Days"
        trigger={(trigger) => <Button {...trigger}>Open</Button>}
      >
        <PopupChoice value="Day 40" onValueChange={() => {}}>
          <For each={Array.from({ length: 60 }, (_, i) => `Day ${i + 1}`)}>
            {(day) => <PopupOption value={day}>{day}</PopupOption>}
          </For>
        </PopupChoice>
      </PopupMenu>
    ));
    await page.getByRole("button", { name: "Open" }).click();
    arrive();
    const picked = page.getByRole("menuitemradio", { name: "Day 40" });
    await expect.element(picked).toHaveFocus();
    await expect.element(picked).toBeInViewport();
  },
);

test("a menu the app opens has the focus", async () => {
  arrive();
  const [open, setOpen] = createSignal(false);
  renderInApp(() => (
    <PopupMenu
      open={open()}
      onOpenChange={setOpen}
      title="Things"
      trigger={(trigger) => <Button {...trigger}>Open</Button>}
    >
      <PopupItem onSelect={() => {}}>Entry</PopupItem>
    </PopupMenu>
  ));
  setOpen(true);
  await expect.element(page.getByRole("menu")).toHaveFocus();
});

const BESIDE_EACH_OTHER = {
  ...KINDS,
  "icon button": () => <IconButton name="Open">O</IconButton>,
  "dialog beside a button": () => (
    <>
      <Button>Open</Button>
      <PopupDialog open={false} title="Things" onCancel={() => {}} />
    </>
  ),
  "question beside a button": () => (
    <>
      <Button>Open</Button>
      <PopupQuestion
        open={false}
        title="Things"
        action="Yes"
        onAction={() => {}}
        cancel="No"
        onCancel={() => {}}
      />
    </>
  ),
};

test.each(Object.entries(BESIDE_EACH_OTHER))(
  "%s: several side by side stay where they are as their code comes",
  async (_, show) => {
    renderInApp(() => (
      <div data-row="">
        <For each={[1, 2, 3]}>{show}</For>
      </div>
    ));
    const row = document.querySelector("[data-row]")!;
    const last = [...row.querySelectorAll("button")].at(-1)!;
    last.focus();
    const taken: Node[] = [];
    const watch = new MutationObserver((all) =>
      taken.push(...all.flatMap(({ removedNodes }) => [...removedNodes])),
    );
    watch.observe(row, { childList: true, subtree: true });
    arrive();
    await new Promise(requestAnimationFrame);
    watch.disconnect();
    expect(taken.filter((node) => node instanceof Element)).toEqual([]);
    expect(document.activeElement).toBe(last);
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

test("an icon button whose popup is open has no tooltip, and Esc closes the popup", async () => {
  arrive();
  renderInApp(KINDS["popover at an icon button"]);
  const open = page.getByRole("button", { name: "Open" });
  await open.hover();
  await expect.element(page.getByRole("tooltip")).toBeVisible();
  await open.click();
  await expect.element(page.getByText("Entry")).toBeVisible();
  await expect.element(page.getByRole("tooltip")).not.toBeInTheDocument();
  await page.getByText("Entry").hover();
  await open.hover({ force: true });
  await expect.element(page.getByRole("tooltip")).not.toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByText("Entry")).not.toBeInTheDocument();
});

const AT_ICONS = {
  menu: (icon: PopupTrigger) => (
    <PopupMenu title="Things" trigger={icon}>
      <PopupItem onSelect={() => {}}>Entry</PopupItem>
    </PopupMenu>
  ),
  "list in a menu": (icon: PopupTrigger) => (
    <PopupMenu title="Things" trigger={icon}>
      <PopupChoice value="Entry" onValueChange={() => {}}>
        <PopupOption value="Entry">Entry</PopupOption>
      </PopupChoice>
    </PopupMenu>
  ),
  popover: (icon: PopupTrigger) => (
    <PopupPopover title="Things" trigger={icon}>
      <p>Entry</p>
    </PopupPopover>
  ),
};
test.each(
  Object.entries(AT_ICONS).flatMap(([kind, show]) => [
    [kind, "there", show] as const,
    [kind, "not there yet", show] as const,
  ]),
)(
  "a %s hangs at its icon button, with their code %s",
  async (_, code, show) => {
    if (code === "there") arrive();
    renderInApp(() => (
      <div class="p-40">
        {show((trigger) => (
          <IconButton {...trigger} name="Open">
            O
          </IconButton>
        ))}
      </div>
    ));
    arrive();
    const icon = page.getByRole("button", { name: "Open" });
    const entry = page.getByText("Entry", { exact: true });
    for (let i = 0; i < 2; i++) {
      await icon.click();
      await expect.element(entry).toBeVisible();
      const at = icon.element().getBoundingClientRect();
      const popup = entry.element().closest("[data-popup]")!;
      await expect
        .poll(() => popup.getBoundingClientRect().top - at.bottom)
        .toBe(4);
      const { left, right } = popup.getBoundingClientRect();
      expect(left < at.right && right > at.left).toBe(true);
      await userEvent.keyboard("{Escape}");
      await expect.element(entry).not.toBeInTheDocument();
    }
  },
);

test.each(["there", "not there yet"])(
  "an app's `ref` gets an icon button once, with its tooltip's code %s",
  async (code) => {
    if (code === "there") arrive();
    const own = vi.fn();
    renderInApp(() => (
      <IconButton ref={own} name="Open">
        O
      </IconButton>
    ));
    arrive();
    const icon = page.getByRole("button", { name: "Open" });
    await icon.hover();
    await expect.element(page.getByRole("tooltip")).toBeVisible();
    expect(own.mock.calls).toEqual([[icon.element()]]);
  },
);

test("without a connection the code is asked for again", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout"] });
  const server = vi.spyOn(window, "fetch").mockRejectedValue(new TypeError());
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
    server.mockRestore();
    vi.useRealTimers();
  }
});

test.each(Object.entries(KINDS))(
  "%s: pressed before its code is there it opens then without a warning of Solid",
  async (kind, show) => {
    renderInApp(show);
    await control(kind).click();
    const { artifact } = await captureArtifact(
      async () => {
        arrive();
        await expect
          .element(page.getByText("Entry", { exact: true }))
          .toBeVisible();
      },
      { scenario: "late-popup" },
    );
    expect(artifact).toHaveNoDiagnostics();
  },
);

test.each(
  (["menu", "select"] as const).flatMap((kind) => [
    [kind, "after"] as const,
    [kind, "before"] as const,
  ]),
)(
  "%s: the arrow down opens it, pressed %s its code is there",
  async (kind, when) => {
    renderInApp(() => <div class="p-24">{KINDS[kind]()}</div>);
    if (when === "after") arrive();
    (control(kind).element() as HTMLElement).focus();
    await userEvent.keyboard("{ArrowDown}");
    arrive();
    await expect
      .element(page.getByText("Entry", { exact: true }), { timeout: 5000 })
      .toBeVisible();
  },
);

test("a menu opened by the arrow up begins at its last entry", async () => {
  renderInApp(() => (
    <PopupMenu
      title="Things"
      trigger={(trigger) => <Button {...trigger}>Open</Button>}
    >
      <PopupItem onSelect={() => {}}>First</PopupItem>
      <PopupItem onSelect={() => {}}>Last</PopupItem>
    </PopupMenu>
  ));
  arrive();
  (control("menu").element() as HTMLElement).focus();
  await userEvent.keyboard("{ArrowUp}");
  await expect
    .element(page.getByRole("menuitem", { name: "Last" }), { timeout: 5000 })
    .toHaveFocus();
});

const hold = (part: string | undefined) => {
  arrived.hold(part);
  flush();
};

/** The app holds the state of the first. */
const Two = () => {
  const [open, setOpen] = createSignal(false);
  return (
    <div class="flex gap-96 p-24">
      <PopupPopover
        open={open()}
        onOpenChange={setOpen}
        title="First"
        trigger={(trigger) => <Button {...trigger}>First</Button>}
      >
        <p>In the first</p>
      </PopupPopover>
      <PopupMenu
        title="Second"
        trigger={(trigger) => <Button {...trigger}>Second</Button>}
      >
        <PopupItem onSelect={() => {}}>In the second</PopupItem>
      </PopupMenu>
    </div>
  );
};
const first = () => page.getByRole("button", { name: "First", exact: true });
const second = () => page.getByRole("button", { name: "Second", exact: true });
const inFirst = () => page.getByText("In the first");
const inSecond = () => page.getByText("In the second");

test.each([390, 1200])(
  "of two buttons pressed before their code is there the last one wins, on %i px",
  async (width) => {
    await page.viewport(width, 800);
    renderInApp(Two);
    await first().click();
    await second().click();
    await first().click();
    await second().click();
    arrive();
    await expect.element(inSecond()).toBeVisible();
    await expect.element(inFirst()).not.toBeInTheDocument();
    expect(first().query()?.ariaExpanded ?? "false").toBe("false");
  },
);

test("a popup whose code is late does not open over one asked for after it", async () => {
  hold("popup-popover-parts");
  renderInApp(Two);
  arrive();
  await first().click();
  await second().click();
  await expect.element(inSecond()).toBeVisible();
  hold(undefined);
  await expect.element(inSecond()).toBeVisible();
  await expect.element(inFirst()).not.toBeInTheDocument();
});

test("a button in an open popup that is pressed before its code is there leaves that one open", async () => {
  hold("popup-menu-parts");
  renderInApp(() => (
    <PopupPopover
      title="First"
      trigger={(trigger) => <Button {...trigger}>First</Button>}
    >
      <p>In the first</p>
      <PopupMenu
        title="Second"
        trigger={(trigger) => <Button {...trigger}>Second</Button>}
      >
        <PopupItem onSelect={() => {}}>In the second</PopupItem>
      </PopupMenu>
    </PopupPopover>
  ));
  arrive();
  await first().click();
  await second().click();
  hold(undefined);
  await expect.element(inSecond()).toBeVisible();
  await expect.element(inFirst()).toBeVisible();
});
