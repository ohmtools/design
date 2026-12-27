import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, For, onSettled, Show } from "solid-js";
import { beforeEach, expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Button } from "~/components/ui/button";
import { keepFieldsAboveKeyboard } from "~/lib/ohmtools/keyboard";
import { createStep } from "~/lib/ohmtools/steps";
import { PopupDialog } from "./popup-dialog";
import { PopupChoice, PopupItem, PopupMenu, PopupOption } from "./popup-menu";
import { PopupPopover } from "./popup-popover";
import { PopupQuestion } from "./popup-question";
import { PopupSelect } from "./popup-select";
import { renderInApp } from "../../../test/render-in-app";

beforeEach(() => page.viewport(1280, 800));

const button = (name: string) =>
  page.getByRole("button", { name, exact: true });

const UNUSABLE: Record<string, () => JSX.Element> = {
  "a hidden file input": () => <input type="file" class="hidden" />,
  "a disabled select": () => <select disabled />,
  "a button out of sight": () => <button type="button" class="invisible" />,
  "a button that explains itself": () => (
    <Button aria-disabled="true">Not yet</Button>
  ),
  "a tab that is not picked": () => <button type="button" tabindex={-1} />,
};

test.each(Object.keys(UNUSABLE))(
  "%s does not cost the first focus",
  async (name) => {
    renderInApp(() => (
      <PopupDialog open title="Photo" onCancel={() => {}}>
        {UNUSABLE[name]!()}
        <Button>Choose</Button>
      </PopupDialog>
    ));
    await expect.element(button("Choose")).toHaveFocus();
  },
);

test("a menu opens at the picked entry; a choice that comes later leaves the focus where it is", async () => {
  const [more, setMore] = createSignal(false);
  const sizes = ["Small", "Medium", "Large"];
  const Choice = (props: { value: string; of: string[] }) => (
    <PopupChoice value={props.value} onValueChange={() => {}}>
      <For each={props.of}>
        {(one) => <PopupOption value={one}>{one}</PopupOption>}
      </For>
    </PopupChoice>
  );
  const entry = (name: string) =>
    page.getByRole("menuitemradio", { name, exact: true });
  renderInApp(() => (
    <PopupMenu
      title="View"
      trigger={(trigger) => <Button {...trigger}>View</Button>}
    >
      <PopupItem onSelect={() => {}}>Reset</PopupItem>
      <Choice value="Medium" of={sizes} />
      <Show when={more()}>
        <Choice value="Dark" of={["Light", "Dark"]} />
      </Show>
    </PopupMenu>
  ));
  for (const open of [
    () => button("View").click(),
    () => userEvent.keyboard("{Enter}"),
  ]) {
    setMore(false);
    await open();
    await expect.element(entry("Medium")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    await expect.element(entry("Large")).toHaveFocus();
    setMore(true);
    await expect.element(entry("Dark")).toBeVisible();
    await new Promise((done) => setTimeout(done, 100));
    await expect.element(entry("Large")).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await expect.element(page.getByRole("menu")).not.toBeInTheDocument();
  }
});

test.each([
  ["a phone", 390],
  ["a wide screen", 1280],
])(
  "on %s a popup whose field takes the focus itself gives it back to its button",
  async (_, width) => {
    await page.viewport(width, 800);
    const [open, setOpen] = createSignal(false);
    function Search() {
      let field!: HTMLInputElement;
      onSettled(() => field.focus());
      return <input ref={field} aria-label="Search" />;
    }
    renderInApp(() => (
      <>
        <Button onClick={() => setOpen(true)}>Dialog</Button>
        <PopupDialog open={open()} title="Find" onCancel={() => setOpen(false)}>
          <Search />
        </PopupDialog>
        <PopupPopover
          title="Find"
          trigger={(trigger) => <Button {...trigger}>Popover</Button>}
        >
          <Search />
        </PopupPopover>
      </>
    ));
    const field = page.getByLabelText("Search");
    for (const name of ["Dialog", "Popover"]) {
      await button(name).click();
      await expect.element(field).toHaveFocus();
      await userEvent.keyboard("{Escape}");
      await expect.element(field).not.toBeInTheDocument();
      await expect.element(button(name)).toHaveFocus();
    }
  },
);

test("Tab goes on behind a popover, also after a question asked from it and a turn there and back", async () => {
  const [asks, setAsks] = createSignal(false);
  renderInApp(() => (
    <>
      <PopupPopover
        title="Rows"
        trigger={(trigger) => <Button {...trigger}>Open</Button>}
      >
        <Button onClick={() => setAsks(true)}>Clear</Button>
        <PopupQuestion
          open={asks()}
          title="Clear all?"
          action="Clear all"
          onAction={() => setAsks(false)}
          cancel="Keep"
          onCancel={() => setAsks(false)}
        />
      </PopupPopover>
      <Button>Behind</Button>
    </>
  ));
  await button("Open").click();
  await button("Clear").click();
  await expect.element(button("Keep")).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("alertdialog")).not.toBeInTheDocument();
  const isDrawer = () =>
    page.getByRole("dialog").element().getBoundingClientRect().width === 390;
  await page.viewport(390, 844);
  await expect.poll(isDrawer).toBe(true);
  await page.viewport(1280, 800);
  await expect.poll(isDrawer).toBe(false);
  const behind = () => page.getByText("Behind").element();
  await expect.poll(() => behind().closest("[inert]")).toBeNull();
  await expect.element(button("Clear")).toHaveFocus();
  await userEvent.keyboard("{Tab}");
  await expect.element(button("Behind")).toHaveFocus();
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
});

test.each(["with", "without"])(
  "%s motion a dialog whose button has gone gives the focus to what was used before",
  async (motion) => {
    const still = document.createElement("style");
    still.textContent =
      "* { animation: none !important; transition: none !important }";
    if (motion === "without") document.head.append(still);
    onTestFinished(() => still.remove());
    const [open, setOpen] = createSignal(false);
    const [there, setThere] = createSignal(true);
    renderInApp(() => (
      <>
        <Button>Row</Button>
        <Show when={there()}>
          <Button onClick={() => setOpen(true)}>Edit</Button>
        </Show>
        <Button>Neighbour</Button>
        <PopupDialog
          open={open()}
          title="Entry"
          onCancel={() => setOpen(false)}
        >
          <Button
            onClick={() => {
              setThere(false);
              setOpen(false);
            }}
          >
            Delete
          </Button>
        </PopupDialog>
      </>
    ));
    await userEvent.click(button("Row"));
    (button("Edit").element() as HTMLElement).focus();
    await userEvent.keyboard("{Enter}");
    await expect.element(button("Delete")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
    await expect.element(button("Row")).toHaveFocus();
  },
);

test.each([
  ["a phone turned to wide", [390, 1280]],
  ["a wide window made narrow", [1280, 390]],
])(
  "on %s an open menu, list or popover gives the focus back to its button, and opens at it again",
  async (_, widths) => {
    renderInApp(() => (
      <div class="pt-50 pl-15">
        <PopupMenu
          title="Actions"
          trigger={(trigger) => <Button {...trigger}>Menu</Button>}
        >
          <PopupItem onSelect={() => {}}>Rename</PopupItem>
        </PopupMenu>
        <PopupSelect
          title="Size"
          value="s"
          onValueChange={() => {}}
          options={[{ value: "s", label: "Small" }]}
        />
        <PopupPopover
          title="Rows"
          trigger={(trigger) => <Button {...trigger}>Popover</Button>}
        >
          <Button>Inside</Button>
        </PopupPopover>
      </div>
    ));
    const opened = () => document.querySelector("[data-popup]:popover-open");
    for (const opener of [
      button("Menu"),
      page.getByRole("combobox"),
      button("Popover"),
    ]) {
      await page.viewport(widths[0]!, 844);
      await opener.click();
      await expect.poll(opened).not.toBeNull();
      await page.viewport(widths[1]!, 844);
      await userEvent.keyboard("{Escape}");
      await expect.poll(opened).toBeNull();
      await expect.element(opener).toHaveFocus();
      await page.viewport(1280, 844);
      await userEvent.keyboard("{Enter}");
      await expect.poll(opened).not.toBeNull();
      const { top } = opened()!.getBoundingClientRect();
      const { bottom } = opener.element().getBoundingClientRect();
      expect(Math.abs(top - bottom)).toBeLessThan(10);
      await userEvent.keyboard("{Escape}");
      await expect.poll(opened).toBeNull();
    }
  },
);

test("a dialog opened by a key in a field gives the focus back to the field, not to a button used before", async () => {
  const [open, setOpen] = createSignal(false);
  renderInApp(() => (
    <>
      <Button>Other</Button>
      <input
        aria-label="Note"
        onKeyDown={(event) => event.key === "F2" && setOpen(true)}
      />
      <PopupDialog open={open()} title="Entry" onCancel={() => setOpen(false)}>
        <Button>Inside</Button>
      </PopupDialog>
    </>
  ));
  await button("Other").click();
  await page.getByLabelText("Note").click();
  await userEvent.keyboard("{F2}");
  await expect.element(button("Inside")).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await expect.element(page.getByLabelText("Note")).toHaveFocus();
});

test("Tab out of a popover closes it, also if it was opened as a drawer and the phone was turned since", async () => {
  await page.viewport(390, 844);
  renderInApp(() => (
    <>
      <PopupPopover
        title="Rows"
        trigger={(trigger) => <Button {...trigger}>Open</Button>}
      >
        <Button>Inside</Button>
      </PopupPopover>
      <Button>Behind</Button>
    </>
  ));
  const width = () =>
    page.getByRole("dialog").element().getBoundingClientRect().width;
  await button("Open").click();
  await expect.poll(width).toBe(390);
  await page.viewport(844, 390);
  await expect.poll(width).toBeLessThan(844);
  const behind = page.getByText("Behind").element();
  await expect.poll(() => behind.closest("[inert]")).toBeNull();
  (button("Inside").element() as HTMLElement).focus();
  await userEvent.keyboard("{Tab}");
  await expect.element(button("Behind")).toHaveFocus();
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
});

test("the page under a menu's drawer cannot be reached, also if the menu was opened before the phone was turned", async () => {
  await page.viewport(844, 390);
  renderInApp(() => (
    <>
      <PopupMenu
        title="Actions"
        trigger={(trigger) => <Button {...trigger}>Act</Button>}
      >
        <PopupItem onSelect={() => {}}>Rename</PopupItem>
      </PopupMenu>
      <Button>Behind</Button>
    </>
  ));
  await button("Act").click();
  await expect.element(page.getByRole("menuitem")).toBeVisible();
  await page.viewport(390, 844);
  await expect
    .poll(() => page.getByRole("menu").element().getBoundingClientRect().width)
    .toBe(390);
  const behind = page.getByText("Behind").element();
  await expect.poll(() => behind.closest("[inert]")).not.toBeNull();
});

test("the Enter in a field that asks a question does not answer it, too", async () => {
  const [asks, setAsks] = createSignal(false);
  renderInApp(() => (
    <>
      <input
        aria-label="Name"
        onKeyDown={(event) => event.key === "Enter" && setAsks(true)}
      />
      <PopupQuestion
        open={asks()}
        title="Overwrite?"
        action="Overwrite"
        onAction={() => setAsks(false)}
        cancel="Keep"
        onCancel={() => setAsks(false)}
      />
    </>
  ));
  await page.getByLabelText("Name").click();
  await userEvent.keyboard("{Enter}");
  await new Promise((done) => setTimeout(done, 100));
  expect(asks()).toBe(true);
});

test.each([
  ["dialog", 390, 844],
  ["dialog", 844, 390],
  ["popover", 390, 844],
  ["popover", 844, 390],
] as const)(
  "the field typed in stays in sight as a phone with an open %s is turned (from %i x %i)",
  async (kind, width, height) => {
    await page.viewport(width, height);
    const Fields = () => (
      <For each={Array.from({ length: 24 }, (_, i) => `Field ${i + 1}`)}>
        {(name) => <input aria-label={name} class="min-h-10 border" />}
      </For>
    );
    renderInApp(() =>
      kind === "dialog" ? (
        <PopupDialog open title="Entry" onCancel={() => {}}>
          <Fields />
        </PopupDialog>
      ) : (
        <PopupPopover
          title="Entry"
          trigger={(trigger) => <Button {...trigger}>Open</Button>}
        >
          <Fields />
        </PopupPopover>
      ),
    );
    if (kind === "popover") await button("Open").click();
    const field = page.getByLabelText("Field 20");
    await field.fill("typed");
    field.element().scrollIntoView({ block: "nearest" });
    await page.viewport(height, width);
    const isInSight = () => {
      const one = field.element();
      const { top, bottom } = one.getBoundingClientRect();
      const place = one.closest("[data-popup-scroller]")!;
      const seen = place.getBoundingClientRect();
      return top >= seen.top && bottom <= Math.min(seen.bottom, width);
    };
    await expect.poll(isInSight).toBe(true);
    await new Promise((done) => setTimeout(done, 300));
    expect(isInSight()).toBe(true);
    await expect.element(field).toHaveFocus();
  },
);

test("a field that somebody has scrolled away from does not come back as the phone is turned", async () => {
  await page.viewport(844, 390);
  const seen = page.getByLabelText("Field 20");
  const toMiddle = () => seen.element().scrollIntoView({ block: "center" });
  const Fields = () => {
    // An app that keeps the place itself
    createEffect(createStep(), (step) => {
      if (step === "narrow") toMiddle();
    });
    return (
      <For each={Array.from({ length: 24 }, (_, i) => `Field ${i + 1}`)}>
        {(name) => <input aria-label={name} class="min-h-10 border" />}
      </For>
    );
  };
  renderInApp(() => (
    <PopupDialog open title="Entry" onCancel={() => {}}>
      <Fields />
    </PopupDialog>
  ));
  const left = page.getByLabelText("Field 1", { exact: true });
  // Else WebKit and Firefox scroll back to it themselves.
  (left.element() as HTMLElement).focus({ preventScroll: true });
  let toldOf = NaN;
  const look = () => (toldOf = left.element().getBoundingClientRect().bottom);
  document.addEventListener("scroll", look, true);
  onTestFinished(() => document.removeEventListener("scroll", look, true));
  await expect.poll(() => (toMiddle(), toldOf)).toBeLessThan(0);
  await page.viewport(390, 844);
  await new Promise((done) => setTimeout(done, 300));
  const { top, bottom } = seen.element().getBoundingClientRect();
  expect(top).toBeGreaterThan(0);
  expect(bottom).toBeLessThan(844);
});

test("Tab from a long dialog's last button brings its first field back into sight", async () => {
  await page.viewport(1280, 500);
  renderInApp(() => (
    <PopupDialog open title="Class" onCancel={() => {}}>
      <For each={Array.from({ length: 30 }, (_, i) => `Field ${i + 1}`)}>
        {(name) => <input aria-label={name} class="block shrink-0" />}
      </For>
    </PopupDialog>
  ));
  const field = (name: string) =>
    page.getByRole("textbox", { name, exact: true });
  await expect.element(field("Field 1")).toHaveFocus();
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
  field("Field 30").element().scrollIntoView();
  await expect.element(field("Field 1")).not.toBeInViewport();
  await userEvent.keyboard("{Tab}");
  await expect.element(field("Field 1")).toHaveFocus();
  await expect.element(field("Field 1")).toBeInViewport();
});

test("Shift+Tab stays in a popover's drawer, which covers its button", async () => {
  await page.viewport(390, 844);
  renderInApp(() => (
    <PopupPopover
      title="Rows"
      trigger={(trigger) => <Button {...trigger}>Open</Button>}
    >
      <Button>Inside</Button>
    </PopupPopover>
  ));
  await button("Open").click();
  const drawer = page.getByRole("dialog").element();
  const hasFocus = () => drawer.contains(document.activeElement);
  await expect.poll(hasFocus).toBe(true);
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
  await expect.poll(hasFocus).toBe(true);
});

test("on a phone Tab brings a field above the buttons of a page, also if there are three", async () => {
  await page.viewport(360, 740);
  renderInApp(() => (
    <PopupDialog
      open
      page
      title="Class"
      onCancel={() => {}}
      footer={
        <>
          <Button>Delete</Button>
          <Button>Cancel</Button>
          <Button>Save</Button>
        </>
      }
    >
      <For each={Array.from({ length: 30 }, (_, i) => `Field ${i + 1}`)}>
        {(name) => <input aria-label={name} class="block h-9 shrink-0" />}
      </For>
    </PopupDialog>
  ));
  await expect.element(button("Save")).toBeVisible();
  const feet = document.querySelector("[data-slot=dialog-footer]")!;
  page.getByRole("textbox").first().element().focus();
  for (let i = 2; i <= 20; i++) {
    await userEvent.keyboard("{Tab}");
    const field = page.getByRole("textbox", {
      name: `Field ${i}`,
      exact: true,
    });
    await expect.element(field).toHaveFocus();
    const { bottom } = field.element().getBoundingClientRect();
    expect(bottom, `Field ${i}`).toBeLessThanOrEqual(
      feet.getBoundingClientRect().top,
    );
  }
});

test("the button of a drawer that opens as it is pressed can be reached until it is let go", async () => {
  await page.viewport(390, 844);
  renderInApp(() => (
    <PopupMenu
      title="Actions"
      trigger={(trigger) => <Button {...trigger}>Act</Button>}
    >
      <PopupItem onSelect={() => {}}>Rename</PopupItem>
    </PopupMenu>
  ));
  const act = button("Act").element();
  const press = (type: string) =>
    act.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerType: "mouse",
        pointerId: 1,
        button: 0,
        isPrimary: true,
      }),
    );
  press("pointerdown");
  await expect.element(page.getByRole("menuitem")).toBeInTheDocument();
  await new Promise((done) => setTimeout(done, 100));
  expect(act.closest("[inert]")).toBeNull();
  press("pointerup");
  await expect.poll(() => act.closest("[inert]")).not.toBeNull();
});

test("on a phone a field in a dialog that is a page of its own is still in sight above the keyboard that its press brings up", async () => {
  await page.viewport(393, 660);
  const KEYBOARD = 300;
  const viewport = window.visualViewport!;
  const showKeyboard = (height: number) => {
    Object.defineProperty(viewport, "height", {
      configurable: true,
      get: () => innerHeight - height,
    });
    viewport.dispatchEvent(new Event("resize"));
  };
  onTestFinished(() => {
    showKeyboard(0);
    delete (viewport as { height?: number }).height;
  });
  onTestFinished(keepFieldsAboveKeyboard());
  renderInApp(() => (
    <PopupDialog
      open
      page
      title="New class"
      onCancel={() => {}}
      footer={
        <>
          <Button variant="outline">Cancel</Button>
          <Button>Create</Button>
        </>
      }
    >
      <For each={Array.from({ length: 12 }, (_, i) => `Field ${i + 1}`)}>
        {(name) => <input aria-label={name} class="h-9 shrink-0 border" />}
      </For>
    </PopupDialog>
  ));
  const field = page.getByLabelText("Field 7", { exact: true });
  await field.click();
  await expect.element(field).toHaveFocus();
  const isSeen = () => {
    const { left, top, bottom, width } = field
      .element()
      .getBoundingClientRect();
    return (
      bottom <= innerHeight - viewportCover() &&
      document.elementFromPoint(left + width / 2, (top + bottom) / 2) ===
        field.element()
    );
  };
  const viewportCover = () => innerHeight - viewport.height;
  expect(isSeen()).toBe(true);
  showKeyboard(KEYBOARD);
  await expect.poll(isSeen).toBe(true);
});
