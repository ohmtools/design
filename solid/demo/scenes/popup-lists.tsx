import { EllipsisVertical, Pencil } from "@lucide/solid";
import { createSignal, For } from "solid-js";
import { AppShell } from "~/components/ohmtools/app-shell";
import {
  PopupChoice,
  PopupGroup,
  PopupItem,
  PopupMenu,
  PopupOption,
  PopupSeparator,
} from "~/components/ohmtools/popup-menu";
import { PopupSelect } from "~/components/ohmtools/popup-select";
import { Button } from "~/components/ui/button";
import { Label } from "~/components/ui/label";

const numbered = (name: string) =>
  Array.from({ length: 60 }, (_, i) => `${name} ${i + 1}`);
const asOptions = (values: string[]) =>
  values.map((value) => ({ value, label: value }));

const COUNTRIES = numbered("Country");
const DAYS = asOptions(numbered("Day"));
const SUBJECTS = asOptions([
  "Maths",
  "Electromagnetic fields and waves in matter, with exercises, a laboratory and an excursion",
  "Electromagneticfieldsandwavesinmatterwithexercisesalaboratoryandanexcursion",
]);

export default function PopupLists() {
  const [last, setLast] = createSignal("nothing");
  const [count, setCount] = createSignal(0);
  const [country, setCountry] = createSignal("Country 40");
  const [day, setDay] = createSignal("Day 40");
  const [subject, setSubject] = createSignal<string>();
  const choose = (name: string) => () => {
    setLast(name);
    setCount((before) => before + 1);
  };
  return (
    <AppShell locale="en" title="Lists" brand="Lists">
      <div class="flex flex-col items-start gap-4 p-4">
        <p>
          Last: {last()}, {count()} in all
        </p>
        <PopupMenu
          title="File actions"
          trigger={(trigger) => (
            <Button variant="outline" {...trigger}>
              Actions
            </Button>
          )}
        >
          <PopupItem icon={<Pencil />} onSelect={choose("Rename")}>
            Rename
          </PopupItem>
          <PopupItem disabled onSelect={choose("Duplicate")}>
            Duplicate
          </PopupItem>
          <PopupGroup label="Export">
            <PopupItem onSelect={choose("As PDF")}>As PDF</PopupItem>
            <PopupItem onSelect={choose("As text")}>As text</PopupItem>
          </PopupGroup>
          <PopupSeparator />
          <PopupItem destructive onSelect={choose("Delete")}>
            Delete
          </PopupItem>
        </PopupMenu>
        <PopupMenu
          title="Country"
          titleHidden
          trigger={(trigger) => (
            <Button variant="outline" {...trigger}>
              Picked: {country()}
            </Button>
          )}
        >
          <PopupChoice value={country()} onValueChange={setCountry}>
            <For each={COUNTRIES}>
              {(one) => <PopupOption value={one}>{one}</PopupOption>}
            </For>
          </PopupChoice>
        </PopupMenu>
        <div class="flex w-40 flex-col gap-2">
          <Label for="day">Day</Label>
          <PopupSelect
            id="day"
            title="Day"
            value={day()}
            onValueChange={setDay}
            options={DAYS}
          />
        </div>
        <PopupSelect
          title="Subject"
          placeholder="Pick a subject"
          class="w-40"
          value={subject()}
          onValueChange={setSubject}
          options={SUBJECTS}
        />
        <PopupSelect
          title="Room"
          placeholder="No rooms"
          disabled
          value={undefined}
          onValueChange={() => {}}
          options={[]}
        />
        <div class="mt-48 self-end">
          <PopupMenu
            title="Entry"
            align="end"
            trigger={(trigger) => (
              <Button
                variant="ghost"
                size="icon"
                aria-label="More"
                {...trigger}
              >
                <EllipsisVertical />
              </Button>
            )}
          >
            <PopupItem onSelect={choose("Move")}>
              Move to another timetable
            </PopupItem>
            <PopupItem onSelect={choose("Copy")}>Copy</PopupItem>
          </PopupMenu>
        </div>
      </div>
    </AppShell>
  );
}
