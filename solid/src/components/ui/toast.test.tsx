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
