import type { JSX } from "@solidjs/web";
import { createSignal, For, Show } from "solid-js";
import { beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Button } from "~/components/ui/button";
import { PopupDialog } from "./popup-dialog";
import { PopupChoice, PopupItem, PopupMenu, PopupOption } from "./popup-menu";
import { renderInApp } from "../../../test/render-in-app";

beforeEach(() => page.viewport(1280, 800));

const button = (name: string) =>
  page.getByRole("button", { name, exact: true });

const UNUSABLE: Record<string, () => JSX.Element> = {
  "a hidden file input": () => <input type="file" class="hidden" />,
  "a disabled select": () => <select disabled />,
  "a button out of sight": () => <button type="button" class="invisible" />,
  "a button that explains itself": () => (
    <Button aria-disabled="true">Not yet</Button>
  ),
  "a tab that is not picked": () => <button type="button" tabindex={-1} />,
};

test.each(Object.keys(UNUSABLE))(
  "%s does not cost the first focus",
  async (name) => {
    renderInApp(() => (
      <PopupDialog open title="Photo" onCancel={() => {}}>
        {UNUSABLE[name]!()}
        <Button>Choose</Button>
      </PopupDialog>
    ));
    await expect.element(button("Choose")).toHaveFocus();
  },
);

test("a menu opens at the picked entry; a choice that comes later leaves the focus where it is", async () => {
  const [more, setMore] = createSignal(false);
  const sizes = ["Small", "Medium", "Large"];
  const Choice = (props: { value: string; of: string[] }) => (
    <PopupChoice value={props.value} onValueChange={() => {}}>
      <For each={props.of}>
        {(one) => <PopupOption value={one}>{one}</PopupOption>}
      </For>
    </PopupChoice>
  );
  const entry = (name: string) =>
    page.getByRole("menuitemradio", { name, exact: true });
  renderInApp(() => (
    <PopupMenu
      title="View"
      trigger={(trigger) => <Button {...trigger}>View</Button>}
    >
      <PopupItem onSelect={() => {}}>Reset</PopupItem>
      <Choice value="Medium" of={sizes} />
      <Show when={more()}>
        <Choice value="Dark" of={["Light", "Dark"]} />
      </Show>
    </PopupMenu>
  ));
  for (const open of [
    () => button("View").click(),
    () => userEvent.keyboard("{Enter}"),
  ]) {
    setMore(false);
    await open();
    await expect.element(entry("Medium")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    await expect.element(entry("Large")).toHaveFocus();
    setMore(true);
    await expect.element(entry("Dark")).toBeVisible();
    await new Promise((done) => setTimeout(done, 100));
    await expect.element(entry("Large")).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await expect.element(page.getByRole("menu")).not.toBeInTheDocument();
  }
});
