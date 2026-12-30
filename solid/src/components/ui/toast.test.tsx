import { flush } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { toast } from "~/lib/ohmtools/toasts";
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
