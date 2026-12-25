import type { ComponentProps } from "@solidjs/web";
import { Bell } from "@lucide/solid";
import { createSignal, For, Show } from "solid-js";
import { AppShell } from "~/components/ohmtools/app-shell";
import { Panel } from "~/components/ohmtools/panel";
import { PopupItem, PopupMenu } from "~/components/ohmtools/popup-menu";
import { PopupPopover } from "~/components/ohmtools/popup-popover";
import { Button } from "~/components/ui/button";
import { createPanels } from "~/lib/ohmtools/open-state";

const Outlined = (props: ComponentProps<"button">) => (
  <Button variant="outline" {...props} />
);

/** What the app takes away while it is open or has the focus */
export default function Vanishing() {
  const panels = createPanels<"notes">();
  const [hasPanel, setHasPanel] = createSignal(true);
  const [items, setItems] = createSignal(["Lamp"]);
  return (
    <AppShell
      locale="en"
      title="Vanishing"
      brand="Vanishing"
      actions={
        <Button
          {...panels.button("notes")}
          variant="ghost"
          size="icon"
          aria-label="Notes"
        >
          <Bell />
        </Button>
      }
    >
      <div class="p-4">
        <PopupPopover
          title="Items"
          trigger={(trigger) => <Outlined {...trigger}>Items</Outlined>}
        >
          <For each={items()} fallback={<p>Nothing left</p>}>
            {(item) => (
              <PopupMenu
                title={item}
                trigger={(trigger) => <Outlined {...trigger}>{item}</Outlined>}
              >
                <PopupItem onSelect={() => setItems([])}>Delete it</PopupItem>
              </PopupMenu>
            )}
          </For>
        </PopupPopover>
      </div>
      <Show when={hasPanel()}>
        <Panel
          {...panels.panel("notes")}
          title="Notes"
          storageKey="demo.vanishing.notes"
        >
          <Outlined class="self-start" onClick={() => setHasPanel(false)}>
            Remove the panel
          </Outlined>
        </Panel>
      </Show>
    </AppShell>
  );
}
