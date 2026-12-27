import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { BOTTOM_BAR } from "~/lib/ohmtools/bottom-bar";
import { centeredToast, toast } from "~/lib/ohmtools/toasts";
import { renderInApp } from "../../../test/render-in-app";
import { Toasters } from "./toast";

test("the circle of a toast that says something is loading turns", async () => {
  renderInApp(() => <Toasters />);
  const id = toast.loading("Reading the plan");
  onTestFinished(() => void toast.dismiss(id));
  flush();
  await expect.element(page.getByText("Reading the plan")).toBeVisible();
  const circle = document.querySelector("[data-slot=toast-region] svg")!;
  await expect
    .poll(() =>
      circle
        .getAnimations({ subtree: true })
        .some((one) => one.effect?.getTiming().iterations === Infinity),
    )
    .toBe(true);
});

test("a toast that had no room beside a high one comes back as that goes", async () => {
  await page.viewport(400, 260);
  renderInApp(() => <Toasters />);
  onTestFinished(() => void toast.dismiss());
  const named = (text: string) => page.getByText(text, { exact: true });
  toast("One", { duration: Infinity });
  toast("Two", { duration: Infinity });
  await expect.element(named("One")).toBeVisible();
  const high = toast("Three", {
    description: "A long text. ".repeat(30),
    duration: Infinity,
  });
  await expect.element(named("Three")).toBeVisible();
  await expect.element(named("Two")).not.toBeInTheDocument();
  toast.dismiss(high);
  await expect.element(named("Two")).toBeVisible();
  await expect.element(named("One")).toBeVisible();
});

test("where the browser knows no `anchor()`, as Safari before 26, a toast is above a phone's bar, too, whole in the window", async () => {
  await page.viewport(390, 844);
  const supports = CSS.supports.bind(CSS);
  vi.spyOn(CSS, "supports").mockImplementation((...asked: [string]) =>
    asked.join().includes("anchor(") ? false : supports(...asked),
  );
  for (const style of document.querySelectorAll("style")) {
    const { textContent } = style;
    style.textContent = textContent.replaceAll("anchor(--", "unknown(--");
    onTestFinished(() => void (style.textContent = textContent));
  }
  const [height, setHeight] = createSignal(80);
  const [isCovered, setIsCovered] = createSignal(false);
  renderInApp(() => (
    <>
      <div
        class={`fixed inset-x-0 bottom-0 ${BOTTOM_BAR}`}
        style={{ height: `${height()}px` }}
        inert={isCovered()}
      />
      <Toasters />
    </>
  ));
  const id = toast("Copied", { duration: Infinity });
  onTestFinished(() => void toast.dismiss(id));
  flush();
  const shown = page.getByRole("listitem");
  await expect.element(shown).toBeVisible();
  const bottom = () => shown.element().getBoundingClientRect().bottom;
  await expect.poll(bottom).toBe(844 - 80 - 16);
  setHeight(120);
  await expect.poll(bottom).toBe(844 - 120 - 16);
  setIsCovered(true);
  await expect.poll(bottom).toBe(844 - 16);
  setIsCovered(false);
  await expect.poll(bottom).toBe(844 - 120 - 16);
  await page.viewport(1280, 800);
  await expect.poll(bottom).toBe(800 - 24);
});

test("two toasts that have room over each other are both shown after a phone is turned, which makes them less high", async () => {
  await page.viewport(320, 568);
  renderInApp(() => <Toasters />);
  onTestFinished(() => void toast.dismiss());
  const named = (text: string) => page.getByText(text, { exact: true });
  for (const text of ["One", "Two"])
    toast(text, {
      description: "The plan could not be read. ".repeat(8),
      duration: Infinity,
    });
  await expect.element(named("One")).toBeVisible();
  await page.viewport(568, 320);
  const newest = named("Two").element().closest("li")!;
  await expect.poll(() => newest.offsetHeight).toBeLessThan(130);
  // It may still be there for a moment.
  await new Promise((done) => setTimeout(done, 500));
  await expect.element(named("One"), { timeout: 3000 }).toBeVisible();
});

test("a finger that misses the button of a toast by a few pixels still hits it", async () => {
  await page.viewport(390, 844);
  renderInApp(() => <Toasters />);
  const undo = vi.fn();
  const id = toast("Deleted", {
    duration: Infinity,
    action: { label: "Undo", onAction: undo },
  });
  onTestFinished(() => void toast.dismiss(id));
  const button = page.getByRole("button", { name: "Undo" });
  await expect.element(button).toBeVisible();
  const row = button.element().closest("li")!;
  await expect
    .poll(() => row.getBoundingClientRect().bottom)
    .toBeLessThanOrEqual(844 - 16);
  const { x, y, width, height } = button.element().getBoundingClientRect();
  // Its corner is its own, not the close button's beside it.
  expect(
    button.element().contains(document.elementFromPoint(x + width - 3, y + 3)),
  ).toBe(true);
  // Within the 40 px that a finger needs
  await page.elementLocator(document.documentElement).click({
    position: { x: x + width / 2, y: y + height / 2 + 19 },
    force: true,
  });
  await expect.poll(() => undo.mock.calls.length).toBe(1);
});

test("a double press on the button of a toast does not press that of the toast that moves into its place", async () => {
  await page.viewport(1280, 800);
  renderInApp(() => <Toasters />);
  onTestFinished(() => void toast.dismiss());
  const undone: string[] = [];
  for (const name of ["Maths", "Physics"])
    toast(`${name} deleted`, {
      duration: Infinity,
      action: { label: "Undo", onAction: () => void undone.push(name) },
    });
  await expect.element(page.getByText("Physics deleted")).toBeVisible();
  const lowest = () =>
    Math.max(
      ...[...document.querySelectorAll("li")].map(
        (one) => one.getBoundingClientRect().bottom,
      ),
    );
  await expect.poll(lowest).toBe(800 - 24);
  const button = page
    .getByRole("listitem")
    .filter({ hasText: "Physics" })
    .getByRole("button", { name: "Undo" });
  const { x, y, width, height } = button.element().getBoundingClientRect();
  const position = { x: x + width / 2, y: y + height / 2 };
  const press = () => userEvent.click(document.documentElement, { position });
  // On a busy machine two presses would lie too far apart.
  vi.spyOn(performance, "now").mockReturnValue(performance.now());
  onTestFinished(() => void vi.restoreAllMocks());
  await press();
  await expect
    .poll(() => {
      const there = document.elementFromPoint(position.x, position.y);
      return there?.closest("li")?.textContent;
    })
    .toContain("Maths");
  await press();
  expect(undone).toEqual(["Physics"]);
});

test("on a phone and a tablet a message about the whole app does not cover a toast of the corner, nor that the message", async () => {
  renderInApp(() => <Toasters />);
  onTestFinished(() => void centeredToast.bottom.dismiss());
  onTestFinished(() => void toast.dismiss());
  toast("Deleted", {
    duration: Infinity,
    action: { label: "Undo", onAction: () => {} },
  });
  centeredToast.bottom("The limit is reached", { duration: Infinity });
  const rowOf = (text: string) =>
    page.getByRole("listitem").filter({ hasText: text });
  for (const [width, height] of [
    [390, 844],
    [834, 1194],
  ] as const) {
    await page.viewport(width, height);
    await expect.element(rowOf("Deleted")).toBeVisible();
    await expect.element(rowOf("The limit is reached")).toBeVisible();
    const overlap = () => {
      const [one, other] = ["Deleted", "The limit is reached"].map((text) =>
        rowOf(text).element().getBoundingClientRect(),
      ) as [DOMRect, DOMRect];
      return (
        Math.min(one.right, other.right) > Math.max(one.left, other.left) &&
        Math.min(one.bottom, other.bottom) > Math.max(one.top, other.top)
      );
    };
    await expect.poll(overlap, { message: `${width}px` }).toBe(false);
  }
});
