import { NotebookText } from "@lucide/solid";
import { createSignal, For } from "solid-js";
import { AppShell } from "~/components/ohmtools/app-shell";
import { Panel } from "~/components/ohmtools/panel";
import { PopupDialog } from "~/components/ohmtools/popup-dialog";
import { PopupPopover } from "~/components/ohmtools/popup-popover";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";

export default function PopupPage() {
  const [cancelled, setCancelled] = createSignal(0);
  const [plans, setPlans] = createSignal(false);
  const [notes, setNotes] = createSignal(false);
  const cancel = () => {
    setCancelled((count) => count + 1);
    setPlans(false);
  };
  return (
    <AppShell
      locale="en"
      title="Trips"
      brand="Trips"
      actions={
        <Button
          variant="ghost"
          size="icon"
          aria-label="Notes"
          onClick={() => setNotes((open) => !open)}
        >
          <NotebookText />
        </Button>
      }
    >
      <div class="flex flex-col items-start gap-4 p-4">
        <p>{cancelled()} cancelled</p>
        <Button variant="outline" onClick={() => setPlans(true)}>
          Plan a trip
        </Button>
        <PopupPopover
          title="Tools"
          trigger={(trigger) => (
            <Button variant="outline" {...trigger}>
              Tools
            </Button>
          )}
        >
          <Button variant="outline" onClick={() => setPlans(true)}>
            Plan from here
          </Button>
        </PopupPopover>
      </div>
      <Panel
        open={notes()}
        onClose={() => setNotes(false)}
        title="Notes"
        storageKey="popup-page-notes"
      >
        <div class="p-4">
          <Button variant="outline" onClick={() => setPlans(true)}>
            Plan from the notes
          </Button>
        </div>
      </Panel>
      <PopupDialog
        page
        open={plans()}
        title="New trip"
        description="Where it goes and what to take along."

        onCancel={cancel}
        footer={
          <>
            <Button variant="ghost" onClick={cancel}>
              Cancel
            </Button>
            <Button onClick={() => setPlans(false)}>Create</Button>
          </>
        }
      >
        <div class="flex flex-col gap-2">
          <Label for="destination">Destination</Label>
          <Input id="destination" />
        </div>
        <For each={Array.from({ length: 40 }, (_, i) => i + 1)}>
          {(n) => <p>Thing {n}</p>}
        </For>
      </PopupDialog>
    </AppShell>
  );
}
