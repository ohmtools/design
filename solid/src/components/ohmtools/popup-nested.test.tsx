import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Button } from "~/components/ui/button";
import { renderInApp } from "../../../test/render-in-app";
import { PopupDialog } from "./popup-dialog";
import { PopupPopover } from "./popup-popover";

const popup = (name: string) => page.getByRole("dialog", { name, exact: true });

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
