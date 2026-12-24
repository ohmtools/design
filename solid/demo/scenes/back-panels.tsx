import { NotebookPen, Users } from "@lucide/solid";
import { createMemo, For, Show } from "solid-js";
import { AppShell } from "~/components/ohmtools/app-shell";
import { Panel } from "~/components/ohmtools/panel";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import { createPanels } from "~/lib/ohmtools/open-state";
import { currentStep } from "~/lib/ohmtools/steps";

const PANELS = [
  { key: "groups", label: "Groups", icon: Users },
  { key: "notes", label: "Notes", icon: NotebookPen },
] as const;
type Key = (typeof PANELS)[number]["key"];

export default function BackPanels() {
  const panels = createPanels<Key>({ open: currentStep() === "wide" ? ["notes"] : [] });
  // While the panel goes it shows what it showed last.
  const shown = createMemo<Key>((before) => panels.open()[0] ?? before ?? "groups");
  return (
    <AppShell
      title="Panels"
      brand="Panels"
      actions={
        <For each={PANELS}>
          {({ key, label, icon: Icon }) => (
            <Button
              variant="ghost"
              size="icon"
              aria-label={label}
              aria-pressed={panels.isOpen(key) ? "true" : "false"}
              onClick={() => panels.toggle(key)}
            >
              <Icon />
            </Button>
          )}
        </For>
      }
    >
      <div class="p-4">
        <Button variant="outline">In the content</Button>
      </div>
      <Panel
        open={panels.open().length > 0}
        onClose={() => panels.hideAll()}
        title={shown() === "groups" ? "All groups" : "All notes"}
        storageKey={`demo.back-panels.${shown()}`}
      >
        <Show
          when={shown() === "groups"}
          fallback={
            <div class="flex flex-col items-start gap-4">
              <Textarea aria-label="Note" />
              <Button variant="outline">Clear the note</Button>
            </div>
          }
        >
          <Button variant="outline" class="self-start">
            Fold all
          </Button>
        </Show>
      </Panel>
    </AppShell>
  );
}
