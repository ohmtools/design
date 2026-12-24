import { useState } from "react";
import { Ellipsis, Pencil } from "lucide-react";
import { AppShell } from "@/components/ohmtools/app-shell";
import { Popup, PopupGroup, PopupItem, PopupSeparator } from "@/components/ohmtools/popup";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const sixty = (name: string) => Array.from({ length: 60 }, (_, i) => `${name} ${i + 1}`);
const COUNTRIES = sixty("Country");
const asItems = (names: readonly string[]) => names.map((name) => ({ value: name, label: name }));
const DAYS = asItems(sixty("Day"));
const SUBJECTS = asItems([
  "Maths",
  "Electromagnetic fields and waves in matter, with exercises, a laboratory and an excursion",
  "Electromagneticfieldsandwavesinmatterwithexercisesalaboratoryandanexcursion",
]);

export default function PopupLists() {
  const [last, setLast] = useState("nothing");
  const [count, setCount] = useState(0);
  const [country, setCountry] = useState("Country 40");
  const [day, setDay] = useState("Day 40");
  const [subject, setSubject] = useState<string | null>(null);
  const act = (name: string) => () => {
    setLast(name);
    setCount((before) => before + 1);
  };

  return (
    <AppShell title="Lists" brand={<span>Lists</span>}>
      <div className="relative flex min-h-0 flex-1 flex-col items-start gap-4 overflow-y-auto p-4">
        <p>
          Last: {last}, {count} in all
        </p>
        <Popup
          kind="menu"
          title="File actions"
          trigger={<Button variant="outline">Actions</Button>}
        >
          <PopupItem icon={<Pencil />} onSelect={act("Rename")}>
            Rename
          </PopupItem>
          <PopupItem disabled onSelect={act("Duplicate")}>
            Duplicate
          </PopupItem>
          <PopupGroup label="Export">
            <PopupItem onSelect={act("As PDF")}>As PDF</PopupItem>
            <PopupItem onSelect={act("As text")}>As text</PopupItem>
          </PopupGroup>
          <PopupSeparator />
          <PopupItem destructive onSelect={act("Delete")}>
            Delete
          </PopupItem>
        </Popup>
        <Popup
          kind="menu"
          title="Country"
          titleHidden
          checks
          trigger={<Button variant="outline">Picked: {country}</Button>}
        >
          {COUNTRIES.map((name) => (
            <PopupItem key={name} checked={name === country} onSelect={() => setCountry(name)}>
              {name}
            </PopupItem>
          ))}
        </Popup>
        <div className="flex w-40 flex-col gap-2">
          <Label htmlFor="day">Day</Label>
          <Popup
            kind="select"
            id="day"
            title="Day"
            value={day}
            onValueChange={setDay}
            items={DAYS}
          />
        </div>
        <Popup
          kind="select"
          title="Subject"
          placeholder="Pick a subject"
          className="w-40"
          value={subject}
          onValueChange={setSubject}
          items={SUBJECTS}
        />
        <Popup
          kind="select"
          title="Room"
          placeholder="No rooms"
          disabled
          value={null}
          onValueChange={() => {}}
          items={[]}
        />
        <div className="mt-48 self-end">
          <Popup
            kind="menu"
            title="Entry"
            align="end"
            trigger={
              <Button variant="ghost" size="icon" aria-label="More">
                <Ellipsis />
              </Button>
            }
          >
            <PopupItem onSelect={act("Move")}>Move to another timetable</PopupItem>
            <PopupItem onSelect={act("Copy")}>Copy</PopupItem>
          </Popup>
        </div>
      </div>
    </AppShell>
  );
}
