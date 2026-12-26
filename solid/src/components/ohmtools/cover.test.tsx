import { captureArtifact } from "../../../test/capture";
import { render } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { createSignal, flush, onSettled, Show } from "solid-js";
import { beforeEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createOpening } from "~/lib/ohmtools/opening";
import { type Level, openLevel } from "~/lib/ohmtools/page-history";
import { AppShell } from "./app-shell";
import { Cover, type CoverProps } from "./cover";
import { PopupQuestion } from "./popup-question";

vi.mock("~/lib/ohmtools/page-history", { spy: true });

beforeEach(async () => {
  await page.viewport(800, 600);
});

const Frame = (props: { children: JSX.Element }) => (
  <AppShell locale="en" title="App" brand="App">
    {props.children}
  </AppShell>
);

type Form = CoverProps["as"];

/** A button "Open <title>" in the content and the cover it opens */
function createExample(title: string, initial: Form = "page") {
  const [open, setOpen] = createSignal(false);
  const [form, setForm] = createSignal<Form>(initial);
  const close = vi.fn(() => void setOpen(false));
  function Example(props: {
    children?: JSX.Element;
    onBack?: (() => void) | undefined;
  }) {
    const opening = createOpening(open);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open {title}
        </button>
        <Cover
          host="aside"
          opening={opening()}
          as={form()}
          title={title}
          onClose={close}
          onBack={props.onBack}
          class="data-closing:pointer-events-none"
        >
          {props.children ?? <button type="button">In {title}</button>}
        </Cover>
      </>
    );
  }
  return {
    Example,
    close,
    /** `later`: together with the next change */
    setOpen(value: boolean, { later = false } = {}) {
      setOpen(value);
      if (!later) flush();
    },
    setForm(value: Form) {
      setForm(value);
      flush();
    },
  };
}

const named = (name: string) =>
  document.querySelector<HTMLElement>(`[aria-label="${name}"]`);
const button = (name: string) =>
  [...document.querySelectorAll("button")].find(
    (one) => one.textContent === name,
  )!;
const main = () => document.querySelector("main")!;
const painted = () =>
  new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
const arrive = (name: string) =>
  named(name)!
    .getAnimations()
    .forEach((one) => one.finish());
const isGone = (name: string) => expect.poll(() => named(name)).toBeNull();

test("everything else in the shell is inert while something covers it, and usable again as it closes", async () => {
  const { Example, setOpen } = createExample("Notes");
  render(() => (
    <Frame>
      <Example />
    </Frame>
  ));
  expect(main().inert).toBe(false);
  setOpen(true);
  expect(main().inert).toBe(true);
  expect(named("Notes")!.inert).toBe(false);
  arrive("Notes");
  setOpen(false);
  expect(main().inert, "at once, not only after it has moved out").toBe(false);
  expect(named("Notes")!.inert).toBe(true);
  await isGone("Notes");
});

test("of several covers only the one opened last can be used, wherever it stands in the document", () => {
  const [one, two] = [createExample("One"), createExample("Two")];
  render(() => (
    <Frame>
      <two.Example />
      <one.Example />
    </Frame>
  ));
  one.setOpen(true);
  two.setOpen(true);
  expect([named("One")!.inert, named("Two")!.inert]).toEqual([true, false]);
  arrive("Two");
  const box = named("Two")!.getBoundingClientRect();
  expect(
    named("Two")!.contains(document.elementFromPoint(box.x + 5, box.y + 5)),
  ).toBe(true);
  two.setOpen(false);
  expect(named("One")!.inert).toBe(false);
});

test("two opened at once lie over each other, and both can be used in turn", async () => {
  const [one, two] = [createExample("One"), createExample("Two")];
  render(() => (
    <Frame>
      <one.Example />
      <two.Example />
    </Frame>
  ));
  one.setOpen(true, { later: true });
  two.setOpen(true);
  const usable = () =>
    ["One", "Two"].filter((name) => named(name)?.inert === false);
  expect(usable()).toHaveLength(1);
  const [top] = usable();
  (top === "One" ? one : two).setOpen(false);
  await isGone(top!);
  expect(usable()).toHaveLength(1);
});

test("closed under an open question, it leaves the focus in the question", async () => {
  const { Example, setOpen } = createExample("Notes", "sheet");
  render(() => (
    <Frame>
      <Example />
      <PopupQuestion
        open
        title="Discard?"
        action="Discard"
        onAction={() => {}}
        cancel="Keep"
        onCancel={() => {}}
      />
    </Frame>
  ));
  setOpen(true);
  button("Keep").focus();
  setOpen(false);
  await isGone("Notes");
  expect(document.activeElement).toBe(button("Keep"));
});

test("a sidebar covers nothing: a region, the content stays usable, and Esc leaves it open", async () => {
  const { Example, setOpen, close } = createExample("Notes", "column");
  render(() => (
    <Frame>
      <Example />
    </Frame>
  ));
  setOpen(true);
  expect(main().inert).toBe(false);
  expect(named("Notes")!.role).toBe("region");
  button("In Notes").focus();
  await userEvent.keyboard("{Escape}");
  expect(close).not.toHaveBeenCalled();
  setOpen(false);
  expect(
    named("Notes"),
    "gone at once, for the picture of a view transition",
  ).toBeNull();
});

test("through every turn it stays the same element with what is typed, marked, focused and scrolled in it", async () => {
  const { Example, setOpen, setForm } = createExample("Notes", "column");
  render(() => (
    <Frame>
      <Example>
        <textarea aria-label="Note" />
        <div data-scroller class="h-20 overflow-y-auto">
          <div class="h-200" />
        </div>
      </Example>
    </Frame>
  ));
  setOpen(true);
  const element = named("Notes")!;
  const field = element.querySelector("textarea")!;
  const scroller = element.querySelector("[data-scroller]")!;
  await userEvent.click(field);
  await userEvent.keyboard("Maths");
  field.setSelectionRange(1, 3);
  scroller.scrollTop = 120;
  for (const [form, role] of [
    ["page", "region"],
    ["sheet", "dialog"],
    ["column", "region"],
    ["dialog", "dialog"],
    ["page", "region"],
  ] as const) {
    setForm(form);
    await painted();
    expect(named("Notes")).toBe(element);
    expect(element.role).toBe(role);
    expect(document.activeElement).toBe(field);
    expect([field.value, field.selectionStart, field.selectionEnd]).toEqual([
      "Maths",
      1,
      3,
    ]);
    expect(scroller.scrollTop).toBe(120);
    expect(
      element.getAnimations(),
      `nothing moves by the turn to a ${form}`,
    ).toEqual([]);
  }
});

test("a sheet comes and goes by itself, and opened again on its way out it turns round", async () => {
  const { Example, setOpen } = createExample("Notes", "sheet");
  render(() => (
    <Frame>
      <Example />
    </Frame>
  ));
  setOpen(true);
  const element = named("Notes")!;
  const durations = () =>
    element
      .getAnimations()
      .map(({ effect }) => effect!.getTiming().duration as number);
  expect(durations()).toEqual([560, 560]);
  arrive("Notes");
  setOpen(false);
  expect(durations()).toEqual([400, 400]);
  setOpen(true);
  await Promise.all(element.getAnimations().map(({ finished }) => finished));
  expect(named("Notes")).toBe(element);
  expect(element.inert).toBe(false);
  setOpen(false);
  await isGone("Notes");
});

test("a sheet in place of another stands there at once, the other one is gone: they never pass each other", async () => {
  const [one, two] = [
    createExample("One", "sheet"),
    createExample("Two", "sheet"),
  ];
  render(() => (
    <Frame>
      <one.Example />
      <two.Example />
    </Frame>
  ));
  one.setOpen(true);
  arrive("One");
  one.setOpen(false, { later: true });
  two.setOpen(true);
  expect(named("One")).toBeNull();
  expect(named("Two")!.getAnimations()).toEqual([]);
  await painted();
  two.setOpen(false);
  expect(
    named("Two")!.getAnimations().length,
    "it moves out as any other",
  ).toBeGreaterThan(0);
  one.setOpen(true);
  expect(named("Two"), "nor while it is still on its way").toBeNull();
});

/** What the browser's back runs for the level opened last */
const browserBack = (layer: Level["layer"], shownByBrowser: boolean) => {
  const [level] = vi
    .mocked(openLevel)
    .mock.calls.findLast(([one]) => one.layer === layer)!;
  return level.back(shownByBrowser);
};

test("gone at once where the browser has shown a swipe back itself, but only that once", async () => {
  const { Example, setOpen, close } = createExample("Notes");
  render(() => (
    <Frame>
      <Example />
    </Frame>
  ));
  const leavesAtOnce = () => {
    setOpen(false);
    return named("Notes") === null;
  };
  setOpen(true);
  expect(browserBack("cover", true), "it has closed").toBe(true);
  expect(close).toHaveBeenCalledOnce();
  expect(named("Notes")).toBeNull();
  setOpen(true);
  arrive("Notes");
  expect(leavesAtOnce(), "closed in another way later").toBe(false);
  await isGone("Notes");

  close.mockImplementationOnce(() => {});
  setOpen(true);
  arrive("Notes");
  expect(
    browserBack("cover", true),
    "refused: it stays open and gets its entry again",
  ).toBe(false);
  expect(leavesAtOnce(), "closed in another way after that").toBe(false);
});

test("back out of a view deeper than one level leaves the level open, out of the last one it is gone", () => {
  const { Example, setOpen } = createExample("Notes");
  const [depth, setDepth] = createSignal(2);
  render(() => (
    <Frame>
      <Example onBack={depth() > 0 ? () => setDepth(depth() - 1) : undefined} />
    </Frame>
  ));
  setOpen(true);
  expect(browserBack("view", false)).toBe(false);
  expect(browserBack("view", false)).toBe(true);
  expect(named("Notes")!.inert).toBe(false);
});

test("a page has the focus itself, a sheet its first control that opens no keyboard", async () => {
  const { Example, setOpen, setForm } = createExample("Notes");
  render(() => (
    <Frame>
      <Example>
        <input aria-label="Search" />
        <button type="button">Clear</button>
      </Example>
    </Frame>
  ));
  setOpen(true);
  await expect.poll(() => document.activeElement).toBe(named("Notes"));
  setOpen(false);
  await isGone("Notes");
  setForm("sheet");
  setOpen(true);
  await expect.poll(() => document.activeElement).toBe(button("Clear"));
});

test("what focuses itself in it keeps the focus", async () => {
  const { Example, setOpen } = createExample("Notes");
  function Field() {
    let field!: HTMLInputElement;
    onSettled(() => field.focus());
    return <input ref={field} aria-label="Search" />;
  }
  render(() => (
    <Frame>
      <Example>
        <Field />
      </Example>
    </Frame>
  ));
  setOpen(true);
  await painted();
  expect(document.activeElement).toBe(named("Search"));
});

test("Esc leaves a view one level deeper first, though that took the focused control along", async () => {
  const { Example, setOpen, close } = createExample("Notes");
  const [sub, setSub] = createSignal(false);
  render(() => (
    <Frame>
      <Example onBack={sub() ? () => setSub(false) : undefined}>
        <Show when={!sub()} fallback={<p>Sub view</p>}>
          <button type="button" onClick={() => setSub(true)}>
            Further
          </button>
        </Show>
      </Example>
    </Frame>
  ));
  setOpen(true);
  await userEvent.click(button("Further"));
  await userEvent.keyboard("{Escape}");
  expect(button("Further")).toBeDefined();
  expect(close).not.toHaveBeenCalled();
  await userEvent.keyboard("{Escape}");
  await isGone("Notes");
});

test("closed, it gives the focus back to what opened it, unless the app has put it elsewhere", async () => {
  const { Example, setOpen } = createExample("Notes");
  render(() => (
    <Frame>
      <Example />
      <input aria-label="Search" />
    </Frame>
  ));
  await userEvent.click(button("Open Notes"));
  await expect.poll(() => document.activeElement).toBe(named("Notes"));
  await userEvent.keyboard("{Escape}");
  expect(document.activeElement).toBe(button("Open Notes"));
  await isGone("Notes");
  await userEvent.click(button("Open Notes"));
  setOpen(false);
  named("Search")!.focus();
  await isGone("Notes");
  expect(document.activeElement).toBe(named("Search"));
});

test("a cover that comes to light again has the focus on what opened the one over it, or as if newly opened", async () => {
  const [below, above] = [
    createExample("Below", "sheet"),
    createExample("Above"),
  ];
  const [offered, setOffered] = createSignal(true);
  render(() => (
    <Frame>
      <below.Example>
        <button type="button">First</button>
        <Show when={offered()}>
          <button type="button" onClick={() => above.setOpen(true)}>
            Further
          </button>
        </Show>
      </below.Example>
      <above.Example />
    </Frame>
  ));
  below.setOpen(true);
  await userEvent.click(button("Further"));
  await expect.poll(() => document.activeElement).toBe(named("Above"));
  above.setOpen(false);
  await isGone("Above");
  expect(document.activeElement).toBe(button("Further"));
  await userEvent.click(button("Further"));
  setOffered(false);
  above.setOpen(false);
  await expect.poll(() => document.activeElement).toBe(button("First"));
});

test("turned while covered, a cover shows what opened the one over it; else it stays scrolled as it was", async () => {
  const [below, above] = [
    createExample("Below", "sheet"),
    createExample("Above"),
  ];
  const [space, setSpace] = createSignal(900);
  render(() => (
    <Frame>
      <below.Example>
        <div
          data-scroller
          class="h-40 overflow-y-auto"
          style={{ "overflow-anchor": "none" }}
        >
          <div style={{ height: `${space()}px` }} />
          <button
            type="button"
            class="block h-10"
            onClick={() => above.setOpen(true)}
          >
            Further
          </button>
          <div class="h-400" />
        </div>
      </below.Example>
      <above.Example />
    </Frame>
  ));
  below.setOpen(true);
  arrive("Below");
  const scroller = document.querySelector("[data-scroller]")!;
  const top = (one: Element) => one.getBoundingClientRect().top;
  for (const turn of [false, true]) {
    // Half of the button is out of sight.
    scroller.scrollTop += top(button("Further")) - top(scroller) + 20;
    button("Further").focus({ preventScroll: true });
    button("Further").click();
    await expect.poll(() => document.activeElement).toBe(named("Above"));
    if (turn) {
      setSpace(300);
      below.setForm("page");
    }
    above.setOpen(false);
    await isGone("Above");
    expect(document.activeElement).toBe(button("Further"));
    const hidden = top(scroller) - top(button("Further"));
    expect(hidden, turn ? "turned" : "not turned").toBeCloseTo(turn ? 0 : 20);
  }
});

test("a press beside a sheet closes it and does nothing else", async () => {
  const { Example, close } = createExample("Notes", "sheet");
  const pressed = vi.fn();
  render(() => (
    <Frame>
      <Example />
      <button type="button" onClick={pressed}>
        In the content
      </button>
    </Frame>
  ));
  await userEvent.click(button("Open Notes"));
  const { x, y } = button("In the content").getBoundingClientRect();
  await userEvent.click(document.body, {
    position: { x: x + 2, y: y + 2 },
    force: true,
  });
  expect(close).toHaveBeenCalledOnce();
  expect(pressed).not.toHaveBeenCalled();
});

test("opening, a turn and closing run only what they concern, and Solid finds nothing to say", async () => {
  const [notes, other] = [
    createExample("Notes", "sheet"),
    createExample("Other"),
  ];
  render(() => (
    <Frame>
      <notes.Example />
      <other.Example />
    </Frame>
  ));
  const steps = {
    open: () => notes.setOpen(true),
    turn: () => notes.setForm("page"),
    close: () => notes.setOpen(false),
  };
  for (const [scenario, act] of Object.entries(steps)) {
    const { artifact } = await captureArtifact(act, { scenario });
    expect(artifact, scenario).toHaveNoDiagnostics();
    expect(artifact, scenario).toStayWithinRerunBudget(25);
  }
  await isGone("Notes");
});
