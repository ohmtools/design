import {
  type Component,
  createMemo,
  createSignal,
  lazy,
  Loading,
  Show,
} from "solid-js";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Button } from "~/components/ui/button";
import { PageEditor } from "./page-editor";
import { PopupDialog } from "./popup-dialog";
import { PopupItem, PopupMenu } from "./popup-menu";
import { PopupPopover } from "./popup-popover";
import { PopupQuestion } from "./popup-question";
import { renderInApp } from "../../../test/render-in-app";

function later<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => (resolve = done));
  return { promise, resolve };
}

const button = (name: string) =>
  page.getByRole("button", { name, exact: true });

const KINDS: Record<
  string,
  {
    role: "dialog" | "alertdialog" | "menu";
    show: Component<{ Late: Component }>;
  }
> = {
  dialog: {
    role: "dialog",
    show: (props) => {
      const [open, setOpen] = createSignal(false);
      return (
        <>
          <Button onClick={() => setOpen(true)}>Open</Button>
          <PopupDialog
            open={open()}
            title="Late"
            footer={<Button>Save</Button>}
            onCancel={() => setOpen(false)}
          >
            <props.Late />
          </PopupDialog>
        </>
      );
    },
  },
  question: {
    role: "alertdialog",
    show: (props) => {
      const [open, setOpen] = createSignal(false);
      return (
        <>
          <Button onClick={() => setOpen(true)}>Open</Button>
          <PopupQuestion
            open={open()}
            title="Late"
            action="Yes"
            onAction={() => {}}
            cancel="No"
            onCancel={() => setOpen(false)}
          >
            <props.Late />
          </PopupQuestion>
        </>
      );
    },
  },
  popover: {
    role: "dialog",
    show: (props) => (
      <PopupPopover
        title="Late"
        trigger={(trigger) => <Button {...trigger}>Open</Button>}
      >
        <props.Late />
      </PopupPopover>
    ),
  },
  menu: {
    role: "menu",
    show: (props) => (
      <PopupMenu
        title="Late"
        trigger={(trigger) => <Button {...trigger}>Open</Button>}
      >
        <props.Late />
      </PopupMenu>
    ),
  },
  "page editor": {
    role: "dialog",
    show: (props) => (
      <PageEditor title="Late" summary="" fits={false}>
        <props.Late />
      </PageEditor>
    ),
  },
};

const Entry = (props: { kind: string; children: string }) => (
  <Show
    when={props.kind === "menu"}
    fallback={<Button>{props.children}</Button>}
  >
    <PopupItem onSelect={() => {}}>{props.children}</PopupItem>
  </Show>
);

const WAYS: Record<
  string,
  (kind: string, arrival: Promise<string>) => Component
> = {
  "an async memo": (kind, arrival) => () => {
    const text = createMemo(() => arrival);
    return (
      <Show when={text()}>{(text) => <Entry kind={kind}>{text()}</Entry>}</Show>
    );
  },
  "a lazy component": (kind, arrival) =>
    lazy(async () => {
      const text = await arrival;
      return { default: () => <Entry kind={kind}>{text}</Entry> };
    }),
};

const CASES = Object.keys(KINDS).flatMap((kind) => [
  [kind, "an async memo", 1280, 800] as const,
  [kind, "a lazy component", 390, 844] as const,
]);

test.each(CASES)(
  "a %s that waits for %s is open at once",
  async (kind, way, width, height) => {
    await page.viewport(width, height);
    const { role, show: Kind } = KINDS[kind]!;
    const { promise, resolve } = later<string>();
    const opener = button(kind === "page editor" ? "Edit" : "Open");
    const Late = WAYS[way]!(kind, promise);
    renderInApp(() => (
      <Loading>
        <Kind Late={Late} />
      </Loading>
    ));
    await opener.click();
    const popup = page.getByRole(role, { name: "Late", exact: true });
    await expect.element(popup).toBeVisible();
    await expect
      .poll(() => popup.element().contains(document.activeElement))
      .toBe(true);
    const isInWindow = () => {
      const { bottom, right } = popup.element().getBoundingClientRect();
      return bottom <= height && right <= width;
    };
    await expect.poll(isInWindow).toBe(true);
    resolve("Arrived");
    await expect.element(popup.getByText("Arrived")).toBeVisible();
    expect(popup.element().contains(document.activeElement)).toBe(true);
    await userEvent.keyboard("{Escape}");
    await expect.element(popup).not.toBeInTheDocument();
    await expect.element(opener).toHaveFocus();
  },
);

test("a popover whose content turns out higher than the room under its trigger moves above it", async () => {
  await page.viewport(1280, 800);
  const { promise, resolve } = later<number>();
  const Late = () => {
    const height = createMemo(() => promise);
    return <div data-late="" style={{ height: `${height()}px` }} />;
  };
  renderInApp(() => (
    <div style={{ position: "fixed", bottom: "150px", left: "40px" }}>
      <PopupPopover
        title="Late"
        trigger={(trigger) => <Button {...trigger}>Open</Button>}
      >
        <Late />
      </PopupPopover>
    </div>
  ));
  await button("Open").click();
  const box = () => page.getByRole("dialog").element().getBoundingClientRect();
  const at = button("Open").element().getBoundingClientRect();
  await expect.poll(() => box().top).toBeCloseTo(at.bottom + 4, 0);
  resolve(300);
  await expect.poll(() => box().height).toBeGreaterThan(300);
  await expect.poll(() => box().bottom).toBeCloseTo(at.top - 4, 0);
});

test("a question asked while the dialog under it still loads can be answered, and what is late comes under it", async () => {
  await page.viewport(1280, 800);
  const { promise, resolve } = later<string>();
  const [asks, setAsks] = createSignal(false);
  const Late = () => {
    const text = createMemo(() => promise);
    return <p>{text()}</p>;
  };
  renderInApp(() => (
    <Loading>
      <PopupDialog open title="Edit" onCancel={() => {}}>
        <Late />
      </PopupDialog>
      <PopupQuestion
        open={asks()}
        title="Discard?"
        action="Discard"
        onAction={() => {}}
        cancel="Keep"
        onCancel={() => setAsks(false)}
      />
    </Loading>
  ));
  await expect.element(page.getByRole("dialog")).toBeVisible();
  setAsks(true);
  await expect.element(page.getByRole("alertdialog")).toBeVisible();
  resolve("Arrived");
  await expect.element(page.getByText("Arrived")).toBeInTheDocument();
  await button("Keep").click();
  await expect.element(page.getByRole("alertdialog")).not.toBeInTheDocument();
  await expect
    .element(page.getByRole("dialog").getByText("Arrived"))
    .toBeVisible();
});
