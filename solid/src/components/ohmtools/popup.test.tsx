import { captureArtifact } from "../../../test/capture";
import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, flush, For, Repeat, Show } from "solid-js";
import { beforeEach, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Button } from "~/components/ui/button";
import { Field, FieldLabel } from "~/components/ui/field";
import { PageEditor } from "./page-editor";
import { PopupDialog } from "./popup-dialog";
import { PopupChoice, PopupItem, PopupMenu, PopupOption } from "./popup-menu";
import { PopupPopover } from "./popup-popover";
import { PopupQuestion } from "./popup-question";
import { PopupSelect } from "./popup-select";
import { OWN_SCOPES } from "../../../test/own-scopes";
import { renderInApp } from "../../../test/render-in-app";

const WIDE = [1280, 800] as const;
const PHONE = [390, 844] as const;

beforeEach(async () => {
  await page.viewport(...WIDE);
  document.documentElement.classList.remove("dark");
});

const button = (name: string) =>
  page.getByRole("button", { name, exact: true });
const popup = (name: string) => page.getByRole("dialog", { name, exact: true });
const scrim = (one: Element) =>
  getComputedStyle(one, "::backdrop").backgroundColor;
const CLEAR = "rgba(0, 0, 0, 0)";

/** Is it what a press in its middle hits? */
function isOnTop(one: Element) {
  const { x, y, width, height } = one.getBoundingClientRect();
  return one.contains(document.elementFromPoint(x + width / 2, y + height / 2));
}

test.each(["light", "dark"])(
  "in %s mode a dialog darkens what lies under it, a menu does not",
  async (mode) => {
    document.documentElement.classList.toggle("dark", mode === "dark");
    const [open, setOpen] = createSignal(false);
    renderInApp(() => (
      <>
        <PopupMenu
          title="Actions"
          trigger={(trigger) => <Button {...trigger}>Act</Button>}
        >
          <PopupItem onSelect={() => setOpen(true)}>Rename</PopupItem>
        </PopupMenu>
        <PopupDialog
          open={open()}
          title="Name"
          onCancel={() => setOpen(false)}
        />
      </>
    ));
    await button("Act").click();
    expect(scrim(page.getByRole("menu").element())).toBe(CLEAR);
    await page.getByRole("menuitem").click();
    await expect.element(popup("Name")).toBeVisible();
    expect(scrim(popup("Name").element())).toBe(
      mode === "dark" ? "rgba(0, 0, 0, 0.7)" : "rgba(0, 0, 0, 0.4)",
    );
  },
);

test("what is dark already is not darkened again, what a closed editor leaves is not dark", async () => {
  const [asks, setAsks] = createSignal(false);
  const [edits, setEdits] = createSignal(false);
  renderInApp(() => (
    <>
      <PageEditor fits={false} title="Lamp" summary="A lamp">
        <Button onClick={() => setAsks(true)}>Clear</Button>
      </PageEditor>
      <Button onClick={() => setEdits(true)}>Rename</Button>
      <PopupDialog open={edits()} title="Name" onCancel={() => setEdits(false)}>
        <Button onClick={() => setAsks(true)}>Reset</Button>
      </PopupDialog>
      <PopupQuestion
        open={asks()}
        title="Sure?"
        action="Yes"
        onAction={() => {}}
        cancel="No"
        onCancel={() => setAsks(false)}
      />
    </>
  ));
  const question = page.getByRole("alertdialog");
  for (const [width, height] of [WIDE, PHONE]) {
    await page.viewport(width, height);
    await button("Rename").click();
    await expect.element(popup("Name")).toBeVisible();
    expect(scrim(popup("Name").element())).not.toBe(CLEAR);
    await button("Reset").click();
    await expect.element(question).toBeVisible();
    expect(scrim(question.element())).toBe(CLEAR);
    await userEvent.keyboard("{Escape}");
    await expect.element(question).not.toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await expect.element(popup("Name")).not.toBeInTheDocument();

    await button("Edit").click();
    await expect.element(popup("Lamp")).toBeVisible();
    await button("Clear").click();
    await expect.element(question).toBeVisible();
    expect(scrim(question.element())).toBe(CLEAR);
    await userEvent.keyboard("{Escape}");
    await expect.element(question).not.toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await expect.element(popup("Lamp")).not.toBeInTheDocument();
  }
});

test("over a dialog that a phone shows as a page, which darkens nothing, a drawer darkens what lies under it", async () => {
  await page.viewport(...PHONE);
  const [asks, setAsks] = createSignal(false);
  renderInApp(() => (
    <PopupDialog page open title="Trip" onCancel={() => {}}>
      <Button onClick={() => setAsks(true)}>Clear</Button>
      <PopupQuestion
        open={asks()}
        title="Sure?"
        action="Yes"
        onAction={() => {}}
        cancel="No"
        onCancel={() => setAsks(false)}
      />
    </PopupDialog>
  ));
  await button("Clear").click();
  const question = page.getByRole("alertdialog");
  await expect.element(question).toBeVisible();
  expect(scrim(popup("Trip").element())).toBe(CLEAR);
  expect(scrim(question.element())).not.toBe(CLEAR);
});

test("a question left open as the dialog under it closes darkens the page itself", async () => {
  const [open, setOpen] = createSignal(true);
  renderInApp(() => (
    <>
      <PopupDialog open={open()} title="Name" onCancel={() => {}} />
      <PopupQuestion
        open
        title="Sure?"
        action="Yes"
        onAction={() => {}}
        cancel="No"
        onCancel={() => {}}
      />
    </>
  ));
  const question = page.getByRole("alertdialog");
  await expect.element(question).toBeVisible();
  await expect.poll(() => scrim(question.element())).toBe(CLEAR);
  setOpen(false);
  await expect.poll(() => scrim(question.element())).not.toBe(CLEAR);
});

test("options written in place keep their entries as one of them changes in the open list", async () => {
  const [name, setName] = createSignal("Two");
  renderInApp(() => (
    <PopupSelect
      title="Number"
      value="a"
      onValueChange={() => {}}
      options={[
        { value: "a", label: "One" },
        { value: "b", label: name() },
      ]}
    />
  ));
  await page.getByRole("combobox").click();
  const before = page.getByRole("option").elements();
  expect(before).toHaveLength(2);
  setName("Three");
  await expect
    .element(page.getByRole("option", { name: "Three" }))
    .toBeVisible();
  expect(page.getByRole("option").elements()).toEqual(before);
});

test("a popup can be used although what it was built in is inert", async () => {
  const [inert, setInert] = createSignal(false);
  const act = vi.fn();
  renderInApp(() => (
    <main inert={inert()}>
      <PopupQuestion
        open
        title="Delete?"
        action="Delete"
        onAction={act}
        cancel="Keep"
        onCancel={() => {}}
      />
    </main>
  ));
  setInert(true);
  flush();
  await button("Delete").click();
  expect(act).toHaveBeenCalledOnce();
});

test("the app's own handler on the trigger runs, too, and the state may be the app's", async () => {
  const [open, setOpen] = createSignal(false);
  const [follows, setFollows] = createSignal(false);
  const pressed = vi.fn();
  renderInApp(() => (
    <PopupMenu
      title="Actions"
      open={open()}
      onOpenChange={(wanted) => follows() && setOpen(wanted)}
      trigger={(trigger) => (
        <Button {...trigger} onPointerEnter={pressed}>
          Act
        </Button>
      )}
    >
      <PopupItem onSelect={() => {}}>Rename</PopupItem>
    </PopupMenu>
  ));
  await button("Act").click();
  expect(pressed).toHaveBeenCalled();
  await expect.element(page.getByRole("menu")).not.toBeInTheDocument();
  setFollows(true);
  flush();
  await button("Act").click();
  await expect
    .element(page.getByRole("menu", { name: "Actions" }))
    .toBeVisible();
  setOpen(false);
  await expect.element(page.getByRole("menu")).not.toBeInTheDocument();
});

test("what a popup shows and is called follows the app while it is open", async () => {
  const [name, setName] = createSignal("Lamp");
  renderInApp(() => (
    <PopupDialog
      open
      title={`Edit ${name()}`}
      description={`All about ${name()}`}
      onCancel={() => {}}
    >
      <p>{name()} is a thing.</p>
    </PopupDialog>
  ));
  await expect.element(popup("Edit Lamp")).toBeVisible();
  setName("Chair");
  await expect
    .element(popup("Edit Chair"))
    .toHaveAccessibleDescription("All about Chair");
  await expect.element(page.getByText("Chair is a thing.")).toBeVisible();
});

test("a dialog stays open if the app does not follow Cancel, and closes with the next one", async () => {
  const [open, setOpen] = createSignal(true);
  let refuses = true;
  const cancel = vi.fn(() => void (refuses || setOpen(false)));
  renderInApp(() => (
    <PopupDialog open={open()} title="Edit" onCancel={cancel} />
  ));
  await expect.element(popup("Edit")).toBeVisible();
  await userEvent.keyboard("{Escape}");
  expect(cancel).toHaveBeenCalledTimes(1);
  await expect.element(popup("Edit")).toBeVisible();
  refuses = false;
  await button("Close").click();
  await expect.element(popup("Edit")).not.toBeInTheDocument();
  expect(cancel).toHaveBeenCalledTimes(2);
});

test("a popover may hang beside any element, leaves the focus outside and goes over to another one", async () => {
  const [shown, setShown] = createSignal<HTMLElement>();
  const lessons = ["Maths", "Physics"];
  const pressed = (event: { currentTarget: HTMLElement }) =>
    setShown(event.currentTarget);
  renderInApp(() => (
    <div
      style={{
        display: "flex",
        "flex-direction": "column",
        gap: "200px",
        padding: "40px",
      }}
    >
      <For each={lessons}>
        {(lesson) => (
          <button
            type="button"
            data-lesson=""
            style={{ width: "80px" }}
            onClick={pressed}
          >
            {lesson}
          </button>
        )}
      </For>
      <button type="button">Elsewhere</button>
      <PopupPopover
        title="Lesson"
        open={shown() !== undefined}
        onOpenChange={(open, event) => {
          const on = (event?.target as Element | null)?.closest(
            "[data-lesson]",
          );
          if (!open && !on) setShown(undefined);
        }}
        anchor={shown()}
        side="right"
        align="start"
      >
        <p>{shown()?.textContent} in room 101</p>
        <button type="button">Details</button>
      </PopupPopover>
    </div>
  ));
  for (const lesson of lessons) {
    await button(lesson).click();
    await expect
      .element(popup("Lesson").getByText(`${lesson} in room 101`))
      .toBeVisible();
    const at = button(lesson).element().getBoundingClientRect();
    await expect
      .poll(() => {
        const { x, y } = popup("Lesson").element().getBoundingClientRect();
        return Math.hypot(x - at.right - 8, y - at.y);
      })
      .toBeLessThan(0.5);
    expect(popup("Lesson").element().contains(document.activeElement)).toBe(
      false,
    );
  }
  await button("Elsewhere").click();
  await expect.element(popup("Lesson")).not.toBeInTheDocument();
});

test("a press on the button a popover hangs at closes it, if that button does so, also after a press inside", async () => {
  const [anchor, setAnchor] = createSignal<HTMLElement>();
  renderInApp(() => (
    <>
      <Button
        onClick={({ currentTarget }) =>
          setAnchor((now) => (now ? undefined : currentTarget))
        }
      >
        Week
      </Button>
      <PopupPopover
        title="Weeks"
        open={anchor() !== undefined}
        onOpenChange={() => setAnchor(undefined)}
        anchor={anchor()}
      >
        <button type="button">Next</button>
      </PopupPopover>
    </>
  ));
  // Longer than a double press, whose second half does not count
  const later = () => new Promise((done) => setTimeout(done, 600));
  for (const inside of [false, true]) {
    await button("Week").click();
    await expect.element(popup("Weeks")).toBeVisible();
    if (inside) await button("Next").click();
    await later();
    await button("Week").click();
    await expect.element(popup("Weeks")).not.toBeInTheDocument();
    await later();
    await expect.element(popup("Weeks")).not.toBeInTheDocument();
  }
  await button("Week").click();
  await expect.element(popup("Weeks")).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(popup("Weeks")).not.toBeInTheDocument();
});

test("a press on the text around the link a popover hangs at closes it, also where the keyboard reaches that text", async () => {
  const [anchor, setAnchor] = createSignal<HTMLElement>();
  renderInApp(() => (
    <>
      <div role="region" aria-label="Notes" tabindex={0} class="h-60 p-4">
        <p>Before it</p>
        <Button onClick={({ currentTarget }) => setAnchor(currentTarget)}>
          Link
        </Button>
      </div>
      <PopupPopover
        title="Lost"
        open={anchor() !== undefined}
        onOpenChange={() => setAnchor(undefined)}
        anchor={anchor()}
      >
        <p>It leads nowhere</p>
      </PopupPopover>
    </>
  ));
  await button("Link").click();
  await expect.element(popup("Lost")).toBeVisible();
  await page.getByText("Before it").click();
  await expect
    .element(popup("Lost"), { timeout: 3000 })
    .not.toBeInTheDocument();
});

test("a popover beside what a screen reader pressed, with a click that no pointer or key comes before, takes the focus", async () => {
  const [anchor, setAnchor] = createSignal<HTMLElement>();
  renderInApp(() => (
    <>
      <Button onClick={({ currentTarget }) => setAnchor(() => currentTarget)}>
        Physics
      </Button>
      <PopupPopover
        title="Lesson"
        open={anchor() !== undefined}
        onOpenChange={() => setAnchor(undefined)}
        anchor={anchor()}
      >
        <button type="button">Details</button>
      </PopupPopover>
    </>
  ));
  const opener = button("Physics").element() as HTMLElement;
  opener.focus();
  opener.click();
  await expect.element(popup("Lesson")).toBeVisible();
  await expect
    .poll(() => popup("Lesson").element().contains(document.activeElement))
    .toBe(true);
});

test("a popover that becomes a drawer stays under the question opened from it", async () => {
  await page.viewport(844, 390);
  const [asks, setAsks] = createSignal(false);
  renderInApp(() => (
    <PopupPopover
      title="Settings"
      trigger={(trigger) => <Button {...trigger}>Set</Button>}
    >
      <Button onClick={() => setAsks(true)}>Reset</Button>
      <PopupQuestion
        open={asks()}
        title="Reset?"
        action="Reset all"
        onAction={() => setAsks(false)}
        cancel="Keep all"
        onCancel={() => setAsks(false)}
      />
    </PopupPopover>
  ));
  await button("Set").click();
  await button("Reset").click();
  await expect.element(button("Keep all")).toBeVisible();
  for (const [width, height] of [PHONE, WIDE, PHONE]) {
    await page.viewport(width, height);
    await expect.poll(() => isOnTop(button("Keep all").element())).toBe(true);
  }
  await button("Keep all").click();
  await expect.element(page.getByRole("alertdialog")).not.toBeInTheDocument();
  await expect.element(button("Reset")).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect.element(button("Keep all")).toBeVisible();
});

test("a popover stays open while something in it goes away with the focus or the app moves the focus within it", async () => {
  const [rows, setRows] = createSignal(1);
  let field!: HTMLInputElement;
  renderInApp(() => {
    createEffect(rows, (now) => {
      if (now === 0) field.focus();
    });
    return (
      <PopupPopover
        title="Rows"
        trigger={(trigger) => <Button {...trigger}>Open</Button>}
      >
        <Show when={rows() > 0}>
          <Button onClick={() => setRows(0)}>Remove</Button>
        </Show>
        <input ref={field} aria-label="New row" />
      </PopupPopover>
    );
  });
  await button("Open").click();
  await button("Remove").click();
  await expect.element(page.getByLabelText("New row")).toHaveFocus();
  await expect.element(popup("Rows")).toBeVisible();
});

test("closed, a menu, a list and a popover give the focus back to their trigger, not to what was used before", async () => {
  const [value, setValue] = createSignal("a");
  renderInApp(() => (
    <>
      <Button>First</Button>
      <PopupMenu
        title="Actions"
        trigger={(trigger) => <Button {...trigger}>Menu</Button>}
      >
        <PopupItem onSelect={() => {}}>Rename</PopupItem>
      </PopupMenu>
      <PopupSelect
        title="List"
        value={value()}
        onValueChange={setValue}
        options={[
          { value: "a", label: "One" },
          { value: "b", label: "Two" },
        ]}
      />
      <PopupPopover
        title="Rows"
        trigger={(trigger) => <Button {...trigger}>Popover</Button>}
      >
        <Button>Inside</Button>
      </PopupPopover>
    </>
  ));
  const isOpen = () =>
    document.querySelector("[data-popup]:popover-open") !== null;
  const list = page.getByRole("combobox");
  for (const [trigger, leave] of [
    [button("Menu"), () => page.getByRole("menuitem").click()],
    [list, () => page.getByRole("option", { name: "Two" }).click()],
    [button("Popover"), () => userEvent.keyboard("{Escape}")],
  ] as const) {
    await button("First").click();
    await trigger.click();
    await expect.poll(isOpen).toBe(true);
    await leave();
    await expect.poll(isOpen).toBe(false);
    await expect.element(trigger).toHaveFocus();
  }
});

test("a popover closes without a word when an effect of the app moves the focus out of it", async () => {
  const [moves, setMoves] = createSignal(false);
  let outside!: HTMLInputElement;
  renderInApp(() => {
    createEffect(moves, (now) => {
      if (now) outside.focus();
    });
    return (
      <>
        <input ref={outside} aria-label="Outside" />
        <PopupPopover
          title="Rows"
          trigger={(trigger) => <Button {...trigger}>Open</Button>}
        >
          <Button>Inside</Button>
        </PopupPopover>
      </>
    );
  });
  await button("Open").click();
  await expect.element(button("Inside")).toHaveFocus();
  setMoves(true);
  await expect.element(popup("Rows")).not.toBeInTheDocument();
  await expect.element(page.getByLabelText("Outside")).toHaveFocus();
});

test("a question starts on Cancel, also with a field in its content", async () => {
  renderInApp(() => (
    <PopupQuestion
      open
      title="Delete?"
      action="Delete"
      onAction={() => {}}
      cancel="Keep"
      onCancel={() => {}}
    >
      <input aria-label="Why" />
    </PopupQuestion>
  ));
  await expect.element(button("Keep")).toHaveFocus();
});

test("a list shows labels that are more than text in the field, too", async () => {
  const [value, setValue] = createSignal("a");
  const code = (text: string) => () => <code>{text}</code>;
  renderInApp(() => (
    <PopupSelect
      title="Fold"
      value={value()}
      onValueChange={setValue}
      options={[
        { value: "a", label: code("<<<") },
        { value: "b", label: code(">>>") },
      ]}
    />
  ));
  const field = page.getByRole("combobox", { name: "Fold" });
  await field.click();
  await page.getByRole("option", { name: ">>>" }).click();
  await expect
    .poll(() => field.element().querySelector("code")?.textContent)
    .toBe(">>>");
  setValue("a");
  await expect
    .poll(() => field.element().querySelector("code")?.textContent)
    .toBe("<<<");
});

test("typing finds an entry of a list by the text it shows, also where its label is more than text", async () => {
  renderInApp(() => (
    <PopupSelect
      title="Function"
      value="rect(t)"
      onValueChange={() => {}}
      options={[
        { value: "rect(t)", label: () => <b>Rectangle</b> },
        { value: "u(t)", label: () => <b>Step</b> },
      ]}
    />
  ));
  await page.getByRole("combobox", { name: "Function" }).click();
  await expect
    .element(page.getByRole("option", { name: "Rectangle" }))
    .toHaveFocus();
  await userEvent.keyboard("s");
  await expect
    .element(page.getByRole("option", { name: "Step" }))
    .toHaveFocus();
});

test.each([
  ["text", (text: string) => text],
  ["more than text", (text: string) => () => <b>{text}</b>],
])(
  "typing on a closed field picks an entry by the text it shows, with labels that are %s",
  async (_, label) => {
    const [value, setValue] = createSignal("rect(t)");
    renderInApp(() => (
      <PopupSelect
        title="Function"
        value={value()}
        onValueChange={setValue}
        options={[
          { value: "rect(t)", label: label("Rectangle") },
          { value: "u(t)", label: label("Step") },
        ]}
      />
    ));
    const field = page.getByRole("combobox", { name: "Function" });
    await userEvent.tab();
    await expect.element(field).toHaveFocus();
    await userEvent.keyboard("s");
    await expect.element(field).toHaveTextContent("Step");
    expect(page.getByRole("option").query()).toBeNull();
  },
);

test("a popup that goes with what it was built in leaves nothing behind", async () => {
  await page.viewport(...PHONE);
  const [shown, setShown] = createSignal(true);
  const pressed = vi.fn();
  renderInApp(() => (
    <>
      <button type="button" onClick={pressed}>
        Page
      </button>
      <Show when={shown()}>
        <PopupDialog open title="Edit" onCancel={() => {}} />
      </Show>
    </>
  ));
  await expect.element(popup("Edit")).toBeVisible();
  setShown(false);
  await expect.poll(() => document.querySelector("[data-popup]")).toBeNull();
  await button("Page").click();
  expect(pressed).toHaveBeenCalledOnce();
});

test("choosing in a menu is quiet", async () => {
  const [value, setValue] = createSignal("Entry 4");
  const all = Array.from({ length: 5 }, (_, i) => `Entry ${i + 1}`);
  renderInApp(() => (
    <PopupMenu
      title="Entry"
      trigger={(trigger) => <Button {...trigger}>{value()}</Button>}
    >
      <PopupChoice value={value()} onValueChange={setValue}>
        <For each={all}>
          {(one) => <PopupOption value={one}>{one}</PopupOption>}
        </For>
      </PopupChoice>
    </PopupMenu>
  ));
  await button("Entry 4").click();
  const next = page.getByRole("menuitemradio", {
    name: "Entry 5",
    exact: true,
  });
  await expect.element(next).toBeVisible();
  const { artifact } = await captureArtifact(
    () => (next.element() as HTMLElement).click(),
    {
      scenario: "choose",
    },
  );
  await expect.element(button("Entry 5")).toBeVisible();
  expect(artifact).toHaveNoDiagnostics();
  expect(artifact).toStayWithinRerunBudget(7, { scope: OWN_SCOPES });
});

test("an Esc that a field in a popup uses, or that ends an input method's composition, does not leave the popup", async () => {
  const [open, setOpen] = createSignal(true);
  const cancel = vi.fn(() => void setOpen(false));
  renderInApp(() => (
    <PopupDialog open={open()} title="Edit" onCancel={cancel}>
      <input
        aria-label="Search"
        onKeyDown={(event) => event.preventDefault()}
      />
      <input aria-label="Name" />
    </PopupDialog>
  ));
  await page.getByLabelText("Search").click();
  await userEvent.keyboard("{Escape}");
  const name = page.getByLabelText("Name");
  await name.click();
  const key = { key: "Escape", bubbles: true, cancelable: true };
  // Safari tells it by the 229 alone.
  for (const composing of [{ isComposing: true }, { keyCode: 229 }])
    name
      .element()
      .dispatchEvent(new KeyboardEvent("keydown", { ...key, ...composing }));
  flush();
  expect(cancel).not.toHaveBeenCalled();
  await userEvent.keyboard("{Escape}");
  expect(cancel).toHaveBeenCalledOnce();
});

test("opening a popup scrolls nothing under it", async () => {
  let scroller!: HTMLDivElement;
  renderInApp(() => (
    <div ref={scroller} class="relative h-75 overflow-y-auto">
      <div class="h-72" />
      <PopupPopover
        title="Rows"
        trigger={(trigger) => <Button {...trigger}>Open</Button>}
      >
        <input aria-label="New row" />
      </PopupPopover>
      <div class="h-200" />
    </div>
  ));
  scroller.scrollTop = 20;
  // Playwright's click would scroll the button into sight.
  (button("Open").element() as HTMLElement).click();
  await expect.element(page.getByLabelText("New row")).toHaveFocus();
  expect([scroller.scrollTop, scrollY, document.body.scrollTop]).toEqual([
    20, 0, 0,
  ]);
});

test("a list is as wide as its longest entry, however narrow its field", async () => {
  renderInApp(() => (
    <PopupSelect
      title="Number"
      class="w-15"
      value="a"
      onValueChange={() => {}}
      options={[
        { value: "a", label: "One" },
        { value: "b", label: "One hundred and one" },
      ]}
    />
  ));
  await page.getByRole("combobox").click();
  const heights = page
    .getByRole("option")
    .elements()
    .map((one) => one.getBoundingClientRect().height);
  expect(heights).toHaveLength(2);
  expect(heights[1]).toBeCloseTo(heights[0]!);
});

test("a dialog a phone shows as a page ends with some room, with buttons at its end or without", async () => {
  await page.viewport(...PHONE);
  const [footer, setFooter] = createSignal<string>();
  renderInApp(() => (
    <PopupDialog
      page
      open
      title="Trip"
      onCancel={() => {}}
      footer={
        <Show when={footer()}>{(text) => <Button>{text()}</Button>}</Show>
      }
    >
      <div class="h-300 shrink-0" />
      <p>The end</p>
    </PopupDialog>
  ));
  const roomUnder = (one: Element) => {
    one.scrollIntoView({ block: "end" });
    document.querySelector("[data-popup-scroller]")!.scrollTop = 9999;
    return PHONE[1] - one.getBoundingClientRect().bottom;
  };
  await expect.element(page.getByText("The end")).toBeVisible();
  await expect
    .poll(() => roomUnder(page.getByText("The end").element()))
    .toBe(16);
  flush(() => void setFooter("Create"));
  await expect.poll(() => roomUnder(button("Create").element())).toBe(16);
});

test.each([
  ["Enter", "{Enter>9/}"],
  ["Space", "{ >9/}"],
])(
  "%s held too long opens a question or a menu once, answers nothing in it, and answers once",
  async (_, held) => {
    const answered = vi.fn();
    const [open, setOpen] = createSignal(false);
    renderInApp(() => (
      <>
        <Button onClick={() => setOpen(true)}>Ask</Button>
        <PopupQuestion
          open={open()}
          title="Delete?"
          action="Delete"
          onAction={() => {}}
          cancel="Keep"
          onCancel={() => {
            answered();
            setOpen(false);
          }}
        />
        <PopupMenu
          title="Actions"
          trigger={(trigger) => <Button {...trigger}>Act</Button>}
        >
          <PopupItem onSelect={answered}>Rename</PopupItem>
        </PopupMenu>
      </>
    ));
    const focus = (name: string) =>
      (button(name).element() as HTMLElement).focus();
    focus("Ask");
    await userEvent.keyboard(held);
    await expect.element(button("Keep")).toHaveFocus();
    expect(answered).not.toHaveBeenCalled();
    await userEvent.keyboard(held);
    await expect.element(page.getByRole("alertdialog")).not.toBeInTheDocument();
    expect(answered).toHaveBeenCalledOnce();

    focus("Act");
    await userEvent.keyboard(held);
    await expect
      .element(page.getByRole("menuitem", { name: "Rename" }))
      .toHaveFocus();
    expect(answered).toHaveBeenCalledOnce();
    await userEvent.keyboard(held);
    await expect.element(page.getByRole("menu")).not.toBeInTheDocument();
    expect(answered).toHaveBeenCalledTimes(2);
  },
);

test.each([
  ["right", 568, 320, 0],
  ["left", 568, 320, 0],
  ["right", 320, 256, 0],
  ["left", 320, 256, 0],
  ["right", 568, 320, 2],
] as const)(
  "a popover with room on neither side of its button (%s, %i x %i) is moved back into the window",
  async (side, width, height, turns) => {
    await page.viewport(turns ? 1280 : width, height);
    renderInApp(() => (
      <div class="flex justify-center">
        <PopupPopover
          title="Week"
          side={side}
          trigger={(trigger) => <Button {...trigger}>Open</Button>}
        >
          <div class="h-40" />
        </PopupPopover>
      </div>
    ));
    await button("Open").click();
    const box = () => popup("Week").element().getBoundingClientRect();
    if (turns) {
      const opener = button("Open").element().getBoundingClientRect();
      await expect.poll(() => Math.round(box().left - opener.right)).toBe(4);
      await page.viewport(width, height);
    }
    await expect
      .poll(() => [box().left >= 8, box().right <= width - 8])
      .toEqual([true, true]);
  },
);

test("an open popup stays in the window as a tablet is turned, also if its button lies far down", async () => {
  await page.viewport(834, 1194);
  renderInApp(() => (
    <div class="h-dvh overflow-y-auto">
      <div class="h-250" />
      <PopupPopover
        title="Rows"
        trigger={(trigger) => <Button {...trigger}>Open</Button>}
      >
        <Button>Inside</Button>
      </PopupPopover>
    </div>
  ));
  await button("Open").click();
  await expect.element(button("Inside")).toBeVisible();
  await page.viewport(1194, 834);
  await expect
    .poll(() => popup("Rows").element().getBoundingClientRect().bottom)
    .toBeLessThanOrEqual(834);
});

test("a select in a `Field` is named by the label that stands over it", async () => {
  renderInApp(() => (
    <Field>
      <FieldLabel>Room for the exam</FieldLabel>
      <PopupSelect
        title="Rooms"
        value="a"
        onValueChange={() => {}}
        options={[{ value: "a", label: "A 101" }]}
      />
    </Field>
  ));
  await expect
    .element(page.getByRole("combobox"))
    .toHaveAccessibleName("Room for the exam");
});

test("a dialog and a question take another width by `w-…`, as their `class` says", async () => {
  const [asks, setAsks] = createSignal(false);
  renderInApp(() => (
    <>
      <PopupDialog open={!asks()} title="Trip" class="w-80" />
      <PopupQuestion
        open={asks()}
        title="Delete?"
        class="w-80"
        action="Delete"
        onAction={() => {}}
        cancel="Keep"
        onCancel={() => {}}
      />
    </>
  ));
  const width = (role: "dialog" | "alertdialog") =>
    (page.getByRole(role).element() as HTMLElement).offsetWidth;
  await expect.element(page.getByRole("dialog")).toBeVisible();
  const widths = [width("dialog")];
  flush(() => void setAsks(true));
  await expect.element(page.getByRole("alertdialog")).toBeVisible();
  widths.push(width("alertdialog"));
  expect(widths).toEqual([320, 320]);
});

test("opened by a key with nothing picked, a list begins at its first entry", async () => {
  renderInApp(() => (
    <PopupSelect
      title="Room"
      placeholder="Pick a room"
      value={undefined}
      onValueChange={() => {}}
      options={["A 101", "B 202"].map((value) => ({ value, label: value }))}
    />
  ));
  await userEvent.tab();
  await userEvent.keyboard("{Enter}");
  await expect
    .element(page.getByRole("option", { name: "A 101" }))
    .toHaveFocus();
});

test.each([
  ["Home", "A 101"],
  ["End", "C 303"],
])(
  "%s on a closed field opens its list at that end, whatever is picked",
  async (key, name) => {
    renderInApp(() => (
      <PopupSelect
        title="Room"
        value="B 202"
        onValueChange={() => {}}
        options={["A 101", "B 202", "C 303"].map((value) => ({
          value,
          label: value,
        }))}
      />
    ));
    await userEvent.tab();
    await userEvent.keyboard(`{${key}}`);
    await expect.element(page.getByRole("option", { name })).toHaveFocus();
  },
);

test("a mouse let go outside the window, which Firefox tells the document itself, makes no error", async () => {
  const errors: string[] = [];
  const hear = (event: ErrorEvent) => {
    event.preventDefault();
    errors.push(event.message);
  };
  window.addEventListener("error", hear);
  document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
  window.removeEventListener("error", hear);
  expect(errors).toEqual([]);
});

test.fails(
  "an entry whose work takes a while closes its menu at once",
  async () => {
    renderInApp(() => (
      <PopupMenu
        title="Actions"
        trigger={(trigger) => <Button {...trigger}>Act</Button>}
      >
        <PopupItem onSelect={() => new Promise(() => {})}>Send</PopupItem>
      </PopupMenu>
    ));
    await button("Act").click();
    await page.getByRole("menuitem", { name: "Send" }).click();
    await expect
      .element(page.getByRole("menu"), { timeout: 1000 })
      .not.toBeInTheDocument();
  },
);

test.fails("an error in the work of an entry reaches the app", async () => {
  const errors: unknown[] = [];
  const hear = (event: PromiseRejectionEvent) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    errors.push(event.reason);
  };
  vi.spyOn(console, "error").mockImplementation(() => {});
  window.addEventListener("unhandledrejection", hear, true);
  onTestFinished(() =>
    window.removeEventListener("unhandledrejection", hear, true),
  );
  renderInApp(() => (
    <PopupMenu
      title="Actions"
      trigger={(trigger) => <Button {...trigger}>Act</Button>}
    >
      <PopupItem onSelect={() => Promise.reject("offline")}>Send</PopupItem>
    </PopupMenu>
  ));
  await button("Act").click();
  await page.getByRole("menuitem", { name: "Send" }).click();
  await expect.poll(() => errors, { timeout: 1000 }).toEqual(["offline"]);
});

const SCROLLING: Record<string, (content: () => JSX.Element) => JSX.Element> = {
  dialog: (content) => (
    <PopupDialog open title="Long">
      {content()}
    </PopupDialog>
  ),
  question: (content) => (
    <PopupQuestion
      open
      title="Long"
      action="Yes"
      onAction={() => {}}
      cancel="No"
      onCancel={() => {}}
    >
      {content()}
    </PopupQuestion>
  ),
  popover: (content) => (
    <PopupPopover
      open
      title="Long"
      trigger={(trigger) => <Button {...trigger}>Open</Button>}
    >
      {content()}
    </PopupPopover>
  ),
};

test.fails.each<[string, readonly [number, number]]>(
  Object.keys(SCROLLING).flatMap((kind) => [
    [kind, PHONE],
    [kind, WIDE],
  ]),
)(
  "a formula that scrolls sideways is as high in a %s that scrolls as in one that does not (%s)",
  async (kind, size) => {
    await page.viewport(...size);
    const [lines, setLines] = createSignal(1);
    renderInApp(() =>
      SCROLLING[kind]!(() => (
        <>
          <pre class="overflow-x-auto">f(t) = 1</pre>
          <Repeat count={lines()}>{(i) => <p>Line {i}</p>}</Repeat>
        </>
      )),
    );
    const formula = page.getByText("f(t) = 1");
    await expect.element(formula).toBeVisible();
    const height = () => formula.element().clientHeight;
    const before = height();
    expect(before).toBeGreaterThan(0);
    flush(() => void setLines(60));
    const scroller = formula.element().closest("[data-popup-scroller]")!;
    expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight);
    expect(height()).toBe(before);
  },
);
