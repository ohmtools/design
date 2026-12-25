import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Button } from "~/components/ui/button";
import { renderInApp } from "../../../test/render-in-app";
import { PopupDialog } from "./popup-dialog";
import { PopupPopover } from "./popup-popover";
import { PopupQuestion } from "./popup-question";
import { PopupSelect } from "./popup-select";

const popup = (name: string) => page.getByRole("dialog", { name, exact: true });
const button = (name: string) =>
  page.getByRole("button", { name, exact: true });

test.each([
  ["a phone", "a popover", 390],
  ["a phone", "a dialog", 390],
  ["a wide screen", "a popover", 1280],
  ["a wide screen", "a dialog", 1280],
] as const)(
  "on %s a dialog declared inside %s goes with it, without its Cancel and without a word",
  async (_, outer, width) => {
    await page.viewport(width, 800);
    const [open, setOpen] = createSignal(true);
    const [asks, setAsks] = createSignal(false);
    const cancel = vi.fn(() => setAsks(false));
    const Inside = () => (
      <>
        <Button onClick={() => setAsks(true)}>Plan</Button>
        <PopupDialog page open={asks()} title="New trip" onCancel={cancel}>
          <Button onClick={() => setOpen(false)}>Leave all</Button>
        </PopupDialog>
      </>
    );
    renderInApp(() =>
      outer === "a popover" ? (
        <PopupPopover
          title="Tools"
          open={open()}
          onOpenChange={setOpen}
          anchor={{ x: 100, y: 100 }}
        >
          <Inside />
        </PopupPopover>
      ) : (
        <PopupDialog
          open={open()}
          title="Tools"
          onCancel={() => setOpen(false)}
        >
          <Inside />
        </PopupDialog>
      ),
    );
    await page.getByRole("button", { name: "Plan" }).click();
    await expect.element(popup("New trip")).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect.element(popup("New trip")).not.toBeInTheDocument();
    expect(cancel, "Esc leaves the upper one").toHaveBeenCalledOnce();
    await expect.element(popup("Tools")).toBeVisible();
    setAsks(true);
    flush();
    await expect.element(popup("New trip")).toBeVisible();
    (
      page.getByRole("button", { name: "Leave all" }).element() as HTMLElement
    ).click();
    await expect.element(popup("New trip")).not.toBeInTheDocument();
    await expect.element(popup("Tools")).not.toBeInTheDocument();
    expect(cancel).toHaveBeenCalledOnce();
  },
);

test.each([
  ["a phone", "a dialog", 390],
  ["a phone", "a question", 390],
  ["a wide screen", "a dialog", 1280],
  ["a wide screen", "a question", 1280],
] as const)(
  "on %s a press beside what lies over %s leaves that alone",
  async (_, outer, width) => {
    await page.viewport(width, 800);
    const [explains, setExplains] = createSignal(false);
    const cancel = vi.fn();
    const Inside = () => (
      <>
        <PopupPopover
          title="Why"
          trigger={(trigger) => <Button {...trigger}>Why</Button>}
        >
          It is old.
        </PopupPopover>
        <PopupSelect
          title="Size"
          value="s"
          onValueChange={() => {}}
          options={[{ value: "s", label: "Small" }]}
        />
        <Button onClick={() => setExplains(true)}>Explain</Button>
        <PopupDialog
          open={explains()}
          title="Explanation"
          onCancel={() => setExplains(false)}
        />
      </>
    );
    renderInApp(() =>
      outer === "a dialog" ? (
        <PopupDialog open title="Edit" onCancel={cancel}>
          <Inside />
        </PopupDialog>
      ) : (
        <PopupQuestion
          open
          title="Delete?"
          action="Delete"
          onAction={() => {}}
          cancel="Keep"
          onCancel={cancel}
        >
          <Inside />
        </PopupQuestion>
      ),
    );
    for (const [opener, opened] of [
      [button("Why"), popup("Why")],
      [page.getByRole("combobox"), page.getByRole("listbox")],
      [button("Explain"), popup("Explanation")],
    ] as const) {
      await opener.click();
      await expect.element(opened).toBeVisible();
      await userEvent.click(document.documentElement, {
        position: { x: 3, y: 3 },
        force: true,
      });
      await expect.element(opened).not.toBeInTheDocument();
      await expect.element(opener).toHaveFocus();
    }
    expect(cancel).not.toHaveBeenCalled();
  },
);

test("two dialogs a phone shows as pages, opened at once: the later one lies on top, then the other can be used", async () => {
  await page.viewport(390, 844);
  const [open, setOpen] = createSignal<readonly string[]>([]);
  const Dialog = (props: { title: string }) => (
    <PopupDialog
      page
      open={open().includes(props.title)}
      title={props.title}
      onCancel={() =>
        setOpen((before) => before.filter((one) => one !== props.title))
      }
    >
      <input aria-label={`In ${props.title}`} />
    </PopupDialog>
  );
  renderInApp(() => (
    <>
      <Dialog title="First" />
      <Dialog title="Second" />
    </>
  ));
  flush(() => void setOpen(["First", "Second"]));
  for (const title of ["Second", "First"]) {
    await page.getByLabelText(`In ${title}`).fill("typed");
    await userEvent.keyboard("{Escape}");
    await expect.element(popup(title)).not.toBeInTheDocument();
  }
});

test.each([
  ["a phone turned to wide", [390, 1280]],
  ["a wide window made narrow", [1280, 390]],
])(
  "on %s Esc and a press beside leave what lies over a dialog, not the dialog",
  async (_, widths) => {
    const cancel = vi.fn();
    renderInApp(() => (
      <PopupDialog open title="Edit" onCancel={cancel}>
        <PopupPopover
          title="Why"
          trigger={(trigger) => <Button {...trigger}>Why</Button>}
        >
          It is old.
        </PopupPopover>
        <PopupSelect
          title="Size"
          value="s"
          onValueChange={() => {}}
          options={[{ value: "s", label: "Small" }]}
        />
      </PopupDialog>
    ));
    const leaveBy = {
      Esc: () => userEvent.keyboard("{Escape}"),
      press: () =>
        userEvent.click(document.documentElement, {
          position: { x: 3, y: 3 },
          force: true,
        }),
    };
    for (const leave of [leaveBy.Esc, leaveBy.press])
      for (const [opener, opened] of [
        [button("Why"), popup("Why")],
        [page.getByRole("combobox"), page.getByRole("listbox")],
      ] as const) {
        await page.viewport(widths[0]!, 800);
        await opener.click();
        await expect.element(opened).toBeVisible();
        await page.viewport(widths[1]!, 800);
        await leave();
        await expect.element(opened).not.toBeInTheDocument();
      }
    expect(cancel).not.toHaveBeenCalled();
  },
);
