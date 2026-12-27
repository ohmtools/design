import { captureArtifact } from "../../../test/capture";
import { render } from "@solidjs/testing-library";
import { createSignal, flush, For } from "solid-js";
import { beforeEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { openLevel } from "~/lib/ohmtools/page-history";
import { Slider } from "~/components/ui/slider";
import { AppShell } from "./app-shell";
import { Page } from "./page";
import { PageEditor } from "./page-editor";
import { PopupItem, PopupMenu } from "./popup-menu";

vi.mock("~/lib/ohmtools/page-history", { spy: true });

const PHONE = [390, 844] as const;
const COMPACT = [834, 1194] as const;
beforeEach(() => page.viewport(...PHONE));

const button = (name: string) =>
  page.getByRole("button", { name, exact: true });
const popup = (name: string) => page.getByRole("dialog", { name, exact: true });
const formula = page.getByRole("textbox", { name: "Formula" });

function show() {
  const [fits, setFits] = createSignal(false);
  const [title, setTitle] = createSignal("Functions");
  const [count, setCount] = createSignal(1);
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <PageEditor title={title()} summary="f(t) = 1" fits={fits()}>
        <input aria-label="Formula" />
        <p>{count()} functions</p>
        <PopupMenu
          title="More"
          trigger={(trigger) => (
            <button type="button" {...trigger}>
              More
            </button>
          )}
        >
          <PopupItem onSelect={() => setCount(2)}>Another function</PopupItem>
        </PopupMenu>
      </PageEditor>
      <button type="button">Beside it</button>
    </AppShell>
  ));
  const change = (how: () => void) => {
    how();
    flush();
  };
  return {
    setTitle,
    fit: (now: boolean) => change(() => setFits(now)),
    change,
  };
}

test("content that comes to fit is an ordinary part of the page: no dialog, nothing out of reach", async () => {
  const { fit } = show();
  await button("Edit").click();
  await formula.fill("sin(t)");
  const before = formula.element();
  fit(true);
  expect(formula.element()).toBe(before);
  await expect.element(formula).toHaveFocus();
  await expect.element(formula).toHaveValue("sin(t)");
  await expect.element(popup("Functions")).not.toBeInTheDocument();
  expect(before.closest("[inert], [popover], [hidden], [role]")).toBeNull();
  await button("Beside it").click();
  await expect.element(button("Beside it")).toHaveFocus();
});

test("what does not fit any more is out of sight until its button shows it, as often as that happens", async () => {
  const { fit } = show();
  for (const text of ["sin(t)", "cos(t)"]) {
    fit(true);
    await formula.fill(text);
    fit(false);
    await expect.element(page.getByText("f(t) = 1")).toBeVisible();
    await expect.element(formula).not.toBeInTheDocument();
    await button("Edit").click();
    await expect.element(popup("Functions")).toBeVisible();
    await expect.element(formula).toHaveValue(text);
  }
});

test("closed it gives the focus back to its button and keeps what was typed", async () => {
  show();
  await button("Edit").click();
  await formula.fill("sin(t)");
  await userEvent.keyboard("{Escape}");
  await expect.element(popup("Functions")).not.toBeInTheDocument();
  await expect.element(button("Edit")).toHaveFocus();
  await button("Edit").click();
  await expect.element(formula).toHaveValue("sin(t)");
});

test("a menu in the open editor works and leaves it open", async () => {
  await page.viewport(...COMPACT);
  show();
  await button("Edit").click();
  await button("More").click();
  await page.getByRole("menuitem", { name: "Another function" }).click();
  await expect.element(page.getByText("2 functions")).toBeVisible();
  await expect.element(popup("Functions")).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(popup("Functions")).not.toBeInTheDocument();
});

test("a new title names the open editor, and only what shows it runs again", async () => {
  const { setTitle, change } = show();
  await button("Edit").click();
  const { artifact } = await captureArtifact(
    () => change(() => setTitle("Formulas")),
    {
      scenario: "rename",
    },
  );
  await expect.element(popup("Formulas")).toBeVisible();
  expect(artifact).toHaveNoDiagnostics();
  expect(artifact).toStayWithinRerunBudget(5);
});

test("its button says that it opens a dialog, and whether that is open", async () => {
  show();
  await expect
    .element(button("Edit"))
    .toHaveAttribute("aria-haspopup", "dialog");
  await expect
    .element(button("Edit"))
    .toHaveAttribute("aria-expanded", "false");
  const edit = button("Edit").element();
  await button("Edit").click();
  await expect.element(popup("Functions")).toBeVisible();
  expect(edit.ariaExpanded).toBe("true");
});

/** A finger pulls it down by 60px within 40ms, however busy the machine is. WebKit has no `TouchEvent` here. */
function pullQuickly(drawer: Element) {
  let timeStamp = performance.now();
  const touch = (type: string, y?: number) => {
    const touches = y === undefined ? [] : [{ clientX: 195, clientY: y }];
    const event = new Event(type, { bubbles: true, cancelable: true });
    timeStamp += 10;
    Object.defineProperties(event, {
      touches: { value: touches },
      timeStamp: { value: timeStamp },
    });
    drawer.dispatchEvent(event);
  };
  touch("touchstart", 500);
  for (const y of [520, 540, 560]) touch("touchmove", y);
  touch("touchend");
}

test("each opening moves as the first one, however the last one was left", async () => {
  show();
  const surface = () => popup("Functions").element();
  const reopen = async () => {
    await expect.element(popup("Functions")).not.toBeInTheDocument();
    await button("Edit").click();
    await expect.element(popup("Functions")).toBeVisible();
    await expect.poll(() => getComputedStyle(surface()).translate).toBe("none");
  };
  await button("Edit").click();
  await expect.element(popup("Functions")).toBeVisible();
  const [{ back }] = vi.mocked(openLevel).mock.lastCall!;
  expect(back(true)).toBe(true);
  await reopen();
  expect(getComputedStyle(surface()).transitionProperty).toBe("translate");

  pullQuickly(surface());
  await reopen();
  const drawer = surface();
  await userEvent.keyboard("{Escape}");
  await expect
    .poll(() => getComputedStyle(drawer).transitionDuration)
    .toBe("0.4s");
});

test("a finger that moves a slider in the drawer does not pull the drawer along", async () => {
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <PageEditor title="Functions" summary="t = 3 s">
        <Slider
          aria-label="Time"
          max={10}
          defaultValue={3}
          format={(value) => `t = ${value} s`}
        />
      </PageEditor>
    </AppShell>
  ));
  await button("Edit").click();
  await expect.element(popup("Functions")).toBeVisible();
  const drawer = popup("Functions").element() as HTMLElement;
  await expect.poll(() => getComputedStyle(drawer).translate).toBe("none");
  const box = page
    .getByRole("slider", { name: "Time" })
    .element()
    .getBoundingClientRect();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const pressed = document.elementFromPoint(x, y)!;
  expect(pressed.closest("[data-slot=slider-control]")).not.toBeNull();
  // Fingers seldom go quite level: at its start this one goes down a little more than across.
  const touch = (type: string, dx: number, dy: number) =>
    pressed.dispatchEvent(
      Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
        touches: [{ clientX: x + dx, clientY: y + dy }],
      }),
    );
  touch("touchstart", 0, 0);
  touch("touchmove", 5, 6);
  touch("touchmove", 60, 15);
  expect(drawer.style.translate).toBe("");
});

test("an open editor can be used although a page opened under it", async () => {
  const [helps, setHelps] = createSignal(false);
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <PageEditor title="Functions" summary="f(t) = 1">
        <input aria-label="Formula" />
      </PageEditor>
      <Page open={helps()} onClose={() => setHelps(false)} title="Help">
        How it works
      </Page>
    </AppShell>
  ));
  await button("Edit").click();
  await formula.fill("sin(t)");
  flush(() => void setHelps(true));
  await expect.element(page.getByText("How it works")).toBeInTheDocument();
  expect(popup("Functions").element().closest("[inert]")).toBeNull();
  await expect.element(formula).toHaveFocus();
});

test("closed, an editor leaves the page that opened under it on top, and the rest out of reach", async () => {
  const [helps, setHelps] = createSignal(false);
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <PageEditor title="Functions" summary="f(t) = 1">
        <input aria-label="Formula" />
      </PageEditor>
      <Page open={helps()} onClose={() => setHelps(false)} title="Help">
        How it works
      </Page>
    </AppShell>
  ));
  await button("Edit").click();
  flush(() => void setHelps(true));
  await userEvent.keyboard("{Escape}");
  await expect.element(popup("Functions")).not.toBeInTheDocument();
  const help = page.getByRole("region", { name: "Help" }).element();
  await expect.poll(() => help.contains(document.activeElement)).toBe(true);
  expect(help.closest("[inert]")).toBeNull();
  expect(document.querySelector("main")!.inert).toBe(true);
});

test("a tablet turned with an editor open does not bring up the keyboard: the focus goes to no field", async () => {
  await page.viewport(...COMPACT);
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <PageEditor title="Functions" summary="f(t) = 1">
        <input aria-label="Formula" />
      </PageEditor>
    </AppShell>
  ));
  await expect.element(button("Edit")).toBeVisible();
  document.body.dispatchEvent(
    new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }),
  );
  (button("Edit").element() as HTMLElement).click();
  await expect.element(button("Close")).toHaveFocus();
  await page.viewport(COMPACT[1], COMPACT[0]);
  await expect.element(popup("Functions")).not.toBeInTheDocument();
  await expect.element(formula).toBeVisible();
  await new Promise((done) => setTimeout(done, 200));
  await expect.element(formula).not.toHaveFocus();
});

test("an editor that turns into its summary leaves the focus where it can be seen", async () => {
  await page.viewport(1280, 800);
  const filler = (count: number) => (
    <For each={Array.from({ length: count })}>
      {() => <p class="h-10 shrink-0">Text</p>}
    </For>
  );
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      {filler(15)}
      <PageEditor title="Functions" summary="f(t) = 1">
        {filler(20)}
        <input aria-label="Formula" />
      </PageEditor>
      {filler(60)}
    </AppShell>
  ));
  await formula.fill("sin(t)");
  await page.viewport(834, 800);
  await expect.element(button("Edit")).toHaveFocus();
  await expect
    .poll(() => {
      const { top, bottom } = button("Edit").element().getBoundingClientRect();
      return top >= 0 && bottom <= 800;
    })
    .toBe(true);
});
