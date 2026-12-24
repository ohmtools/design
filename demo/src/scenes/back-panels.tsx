import { useState } from "react";
import { ListTree, NotebookPen } from "lucide-react";
import { AppShell } from "@/components/ohmtools/app-shell";
import { Panel } from "@/components/ohmtools/panel";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { usePanels } from "@/lib/ohmtools/open-state";
import { currentStep } from "@/lib/ohmtools/steps";

type Key = "groups" | "notes";

export default function BackPanels() {
  const panels = usePanels<Key>({ initial: currentStep() === "wide" ? ["notes"] : [] });
  const [shown, setShown] = useState<Key>("notes");
  const open = panels.open[0];
  if (open && open !== shown) setShown(open);

  return (
    <AppShell
      title="Panels"
      brand={<span className="font-heading text-base font-semibold">Panels</span>}
      actions={
        <>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Groups"
            aria-pressed={open === "groups"}
            onClick={() => panels.toggle("groups")}
          >
            <ListTree />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Notes"
            aria-pressed={open === "notes"}
            onClick={() => panels.toggle("notes")}
          >
            <NotebookPen />
          </Button>
        </>
      }
    >
      <div className="p-4">
        <Button variant="outline">In the content</Button>
      </div>
      <Panel
        open={open !== undefined}
        onClose={() => panels.hideAll()}
        title={shown === "groups" ? "All groups" : "All notes"}
        storageKey={`demo.back.${shown}`}
      >
        {shown === "groups" ? (
          <div className="py-4">
            <Button variant="outline">Fold all</Button>
          </div>
        ) : (
          <div className="flex flex-col items-start gap-2 py-4">
            <Label htmlFor="note">Note</Label>
            <Textarea id="note" />
            <Button variant="outline">Clear the note</Button>
          </div>
        )}
      </Panel>
    </AppShell>
  );
}
