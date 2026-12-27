import { Portal } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Button } from "~/components/ui/button";
import { everythingLate } from "~/lib/ohmtools/late";
import { renderInApp } from "../../../test/render-in-app";
import { IconButton } from "./icon-button";
import { PopupItem, PopupMenu } from "./popup-menu";

test("an icon that is off can be reached and says its name, but does nothing", async () => {
  const [isOff, setIsOff] = createSignal(true);
  const onClick = vi.fn();
  renderInApp(() => (
    <>
      <Button>Before</Button>
      <IconButton name="Delete" disabled={isOff()} onClick={onClick}>
        x
      </IconButton>
    </>
  ));
  await everythingLate();
  flush();
  const icon = page.getByRole("button", { name: "Delete" });
  await userEvent.tab();
  await userEvent.tab();
  await expect.element(icon).toHaveFocus();
  await expect.element(icon).toBeDisabled();
  await expect.element(page.getByRole("tooltip")).toHaveTextContent("Delete");
  await userEvent.keyboard("{Enter}");
  await userEvent.keyboard(" ");
  icon.element().dispatchEvent(new MouseEvent("click", { bubbles: true }));
  expect(onClick).not.toHaveBeenCalled();

  setIsOff(false);
  flush();
  await icon.click();
  expect(onClick).toHaveBeenCalledOnce();
});

test("an icon that is off opens no menu either, neither by the mouse nor by the arrow keys", async () => {
  const [isOff, setIsOff] = createSignal(true);
  renderInApp(() => (
    <PopupMenu
      title="More"
      trigger={(trigger) => (
        <IconButton {...trigger} name="More" disabled={isOff()}>
          x
        </IconButton>
      )}
    >
      <PopupItem onSelect={() => {}}>Delete</PopupItem>
    </PopupMenu>
  ));
  await everythingLate();
  flush();
  const icon = page.getByRole("button", { name: "More" });
  const menu = page.getByRole("menu");
  await userEvent.click(icon, { force: true });
  await expect.element(menu).not.toBeInTheDocument();
  (icon.element() as HTMLElement).focus();
  for (const key of ["{ArrowDown}", "{ArrowUp}", "{Enter}", " "]) {
    await userEvent.keyboard(key);
    await expect.element(menu).not.toBeInTheDocument();
  }

  setIsOff(false);
  flush();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(menu).toBeVisible();
});

test("an icon made before it is in the document has its tooltip at its side as well", async () => {
  const bench = document.createElement("div");
  bench.className = "p-40";
  renderInApp(() => (
    <Portal mount={bench}>
      <IconButton name="Setup">x</IconButton>
    </Portal>
  ));
  await everythingLate();
  flush();
  await new Promise((done) => setTimeout(done, 50));
  document.body.append(bench);
  onTestFinished(() => bench.remove());

  const icon = page.getByRole("button", { name: "Setup" });
  const before = icon.element().getBoundingClientRect();
  await icon.hover();
  const tip = page.getByRole("tooltip");
  await expect.element(tip).toBeVisible();
  expect(tip.element().matches(":popover-open")).toBe(true);
  const { bottom, top } = tip.element().getBoundingClientRect();
  expect(bottom <= before.top || top >= before.bottom).toBe(true);
  expect(icon.element().getBoundingClientRect()).toEqual(before);
});

test("an app's `ref` gets the icon button once, also as its tooltip comes later", async () => {
  const press = vi.fn();
  renderInApp(() => (
    <IconButton
      name="Delete"
      ref={(button) => button.addEventListener("click", () => press())}
    >
      x
    </IconButton>
  ));
  await everythingLate();
  flush();
  await page.getByRole("button", { name: "Delete" }).click();
  expect(press).toHaveBeenCalledOnce();
});

test("an icon button keeps the description an app gives it beside its tooltip", async () => {
  renderInApp(() => (
    <>
      <IconButton name="Delete" aria-describedby="hint">
        x
      </IconButton>
      <p id="hint">Only the last week</p>
    </>
  ));
  await everythingLate();
  flush();
  await expect
    .element(page.getByRole("button", { name: "Delete" }))
    .toHaveAccessibleDescription(/Only the last week/);
});

test("an icon button whose tooltip is only its name says that once, not again as its description", async () => {
  renderInApp(() => <IconButton name="Delete">x</IconButton>);
  await everythingLate();
  flush();
  const icon = page.getByRole("button", { name: "Delete" });
  await icon.hover();
  await expect.element(page.getByRole("tooltip")).toBeVisible();
  await expect.element(icon).toHaveAccessibleName("Delete");
  await expect.element(icon).not.toHaveAccessibleDescription();
});

test("an icon button of the type `submit` sends its form, with its tooltip, too", async () => {
  const onSubmit = vi.fn((event: Event) => event.preventDefault());
  renderInApp(() => (
    <form onSubmit={onSubmit}>
      <IconButton type="submit" name="Send">
        x
      </IconButton>
    </form>
  ));
  await everythingLate();
  flush();
  await page.getByRole("button", { name: "Send" }).click();
  expect(onSubmit).toHaveBeenCalledOnce();
});
