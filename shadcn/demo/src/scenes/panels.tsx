import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Info, ListTree, Map, NotebookPen, Plus, Settings, Sigma } from "lucide-react";
import { AppShell } from "@/components/ohmtools/app-shell";
import { Area, type AreaSection } from "@/components/ohmtools/area";
import { Panel } from "@/components/ohmtools/panel";
import { Popup, PopupItem } from "@/components/ohmtools/popup";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useArea, usePanels } from "@/lib/ohmtools/open-state";

type Key = "groups" | "notes" | "map";

const HEADER = [
  { key: "groups", label: "Groups", icon: ListTree },
  { key: "notes", label: "Notes", icon: NotebookPen },
  { key: "map", label: "Map", icon: Map },
] as const;

const numbered = (word: string, from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `${word} ${from + i}`);

const SECTIONS: AreaSection[] = [
  { key: "about", icon: Info, label: "About", content: <p className="py-6">What this is</p> },
  { key: "constants", icon: Sigma, label: "Constants", content: <p className="py-6">c = 3</p> },
];

export default function Panels() {
  const panels = usePanels<Key>({ max: 2 });
  const settings = useArea();
  const [count, setCount] = useState(0);
  const [groups, setGroups] = useState(40);
  const [group, setGroup] = useState<string | null>(null);
  const note = useRef<HTMLTextAreaElement>(null);
  const writeNote = () => {
    flushSync(() => panels.show("notes", { motion: false }));
    note.current?.focus();
  };

  return (
    <AppShell
      title="Panels"
      brand={<span className="font-semibold">Panels</span>}
      actions={
        <>
          {HEADER.map(({ key, label, icon: Icon }) => (
            <Button
              key={key}
              variant="ghost"
              size="icon"
              aria-label={label}
              aria-pressed={panels.open.includes(key)}
              onClick={() => panels.toggle(key)}
            >
              <Icon />
            </Button>
          ))}
          <Button
            variant="ghost"
            size="icon"
            aria-label="Settings"
            onClick={() => settings.toggle()}
          >
            <Settings />
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-start gap-4 p-4">
        <p>Count: {count}</p>
        <Button onClick={() => setCount(count + 1)}>Add one</Button>
        <Popup kind="menu" title="Actions" trigger={<Button variant="outline">Actions</Button>}>
          <PopupItem onSelect={() => setCount(count + 10)}>Add ten</PopupItem>
        </Popup>
        <Button
          variant="outline"
          onClick={() => {
            panels.show("notes");
            panels.show("groups");
          }}
        >
          Notes, then groups
        </Button>
        <Button variant="outline" onClick={writeNote}>
          Write a note
        </Button>
      </div>

      <Panel
        open={panels.isOpen("groups")}
        onClose={() => panels.hide("groups")}
        onBack={group === null ? undefined : () => setGroup(null)}
        title={group ?? "Groups"}
        subtitle={group === null ? `${groups} groups` : "Groups"}
        actions={
          group === null && (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Add a group"
              onClick={() => setGroups(groups + 1)}
            >
              <Plus />
            </Button>
          )
        }
        width={{ min: 300, max: 560, initial: 400 }}
        storageKey="demo.panels.groups"
      >
        {group === null ? (
          <div className="flex flex-col items-start gap-2">
            {numbered("Group", 1, 20).map((one) => (
              <Button key={one} variant="ghost" onClick={() => setGroup(one)}>
                {one}
              </Button>
            ))}
            <Button variant="outline" onClick={() => panels.show("notes")}>
              Show the notes
            </Button>
            <Button variant="outline" onClick={() => settings.showSection("constants")}>
              Show the constants
            </Button>
            {numbered("Group", 21, groups).map((one) => (
              <Button key={one} variant="ghost" onClick={() => setGroup(one)}>
                {one}
              </Button>
            ))}
          </div>
        ) : (
          numbered("Member", 1, 40).map((one) => (
            <p key={one} className="py-2">
              {one}
            </p>
          ))
        )}
      </Panel>
      <Panel
        open={panels.isOpen("notes")}
        onClose={() => panels.hide("notes")}
        title="Notes"
        storageKey="demo.panels.notes"
      >
        {numbered("Line", 1, 20).map((one) => (
          <p key={one} className="py-2">
            {one}
          </p>
        ))}
        <Label htmlFor="note">Note</Label>
        <Textarea id="note" ref={note} className="shrink-0" />
        {numbered("Line", 21, 40).map((one) => (
          <p key={one} className="py-2">
            {one}
          </p>
        ))}
      </Panel>
      <Panel
        open={panels.isOpen("map")}
        onClose={() => panels.hide("map")}
        title="Map"
        storageKey="demo.panels.map"
      >
        <p>Where everything is</p>
      </Panel>

      <Area state={settings} title="Settings" sections={SECTIONS} />
    </AppShell>
  );
}
