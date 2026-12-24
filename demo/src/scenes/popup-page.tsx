import { useState } from "react";
import { NotebookPen } from "lucide-react";
import { AppShell } from "@/components/ohmtools/app-shell";
import { Panel } from "@/components/ohmtools/panel";
import { Popup } from "@/components/ohmtools/popup";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePanels } from "@/lib/ohmtools/open-state";

export default function PopupPage() {
  const panels = usePanels<"notes">();
  const [open, setOpen] = useState(false);
  const [cancelled, setCancelled] = useState(0);
  const cancel = () => setCancelled((before) => before + 1);
  const plan = (label: string) => (
    <Button variant="outline" onClick={() => setOpen(true)}>
      {label}
    </Button>
  );

  return (
    <AppShell
      title="Trips"
      brand={<span>Trips</span>}
      actions={
        <Button
          variant="ghost"
          size="icon"
          aria-label="Notes"
          onClick={() => panels.toggle("notes")}
        >
          <NotebookPen />
        </Button>
      }
    >
      <div className="relative flex min-h-0 flex-1 flex-col items-start gap-4 overflow-y-auto p-4">
        <p>{cancelled} cancelled</p>
        {plan("Plan a trip")}
        <Popup kind="popover" title="Tools" trigger={<Button variant="outline">Tools</Button>}>
          {plan("Plan from here")}
        </Popup>
      </div>
      <Panel
        title="Notes"
        storageKey="scene.notes"
        open={panels.isOpen("notes")}
        onClose={() => panels.hide("notes")}
      >
        <div className="p-4">{plan("Plan from the notes")}</div>
      </Panel>
      <Popup
        kind="dialog"
        page
        open={open}
        onOpenChange={setOpen}
        onCancel={cancel}
        backLabel="Back to the trips"
        title="New trip"
        description="Where it goes and what to take along."
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                cancel();
                setOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button onClick={() => setOpen(false)}>Create</Button>
          </>
        }
      >
        <Label htmlFor="destination">Destination</Label>
        <Input id="destination" />
        <div className="flex flex-col gap-4">
          {Array.from({ length: 40 }, (_, i) => (
            <p key={i}>Thing {i + 1}</p>
          ))}
        </div>
      </Popup>
    </AppShell>
  );
}
