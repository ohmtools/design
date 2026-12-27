import { flush } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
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
