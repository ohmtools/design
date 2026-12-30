import { useState } from "react";
import { AppShell } from "@/components/ohmtools/app-shell";
import { Popup } from "@/components/ohmtools/popup";
import { LanguageTabs } from "@/components/ohmtools/settings";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const LONG_WORD = "Wahlpflichtfachvertiefungsrichtung";

/** What the demo itself does not show, under `?scene=controls` */
export function Controls() {
  return (
    <AppShell title="Controls" brand={<span>Controls</span>}>
      <div className="relative flex min-h-0 flex-1 flex-col items-start gap-6 overflow-y-auto p-4">
        <LongDialog />
        <LongQuestion />
        <ShorterList />
        <ToggleGroup aria-label="Style" defaultValue={["bold"]}>
          <ToggleGroupItem value="bold">Bold</ToggleGroupItem>
          <ToggleGroupItem value="italic">Italic</ToggleGroupItem>
        </ToggleGroup>
        <ToggleGroup aria-label="Days" spacing={0} defaultValue={["tue"]}>
          <ToggleGroupItem value="mon">Mon</ToggleGroupItem>
          <ToggleGroupItem value="tue">Tue</ToggleGroupItem>
          <ToggleGroupItem value="wed">Wed</ToggleGroupItem>
        </ToggleGroup>
        <Variants />
        <LanguageTabs
          locales={["de", "en"]}
          value="de"
          onChange={() => {}}
          label="Language"
        />
        <DayField />
        <PickedDay />
        <ResettableForm />
        <FieldSet disabled>
          <FieldLegend>Locked</FieldLegend>
          <Label>
            <Checkbox />
            Locked by its group
          </Label>
        </FieldSet>
        <Popup
          kind="popover"
          title="Far down"
          trigger={<Button variant="outline">Far down</Button>}
        >
          <p>Room 101</p>
          <Variants />
        </Popup>
      </div>
    </AppShell>
  );
}

const VARIANTS = [
  "default",
  "outline",
  "secondary",
  "ghost",
  "destructive",
  "link",
] as const;

function Variants() {
  return (
    <div role="group" aria-label="Variants" className="flex flex-wrap gap-2">
      {VARIANTS.map((variant) => (
        <Button key={variant} variant={variant} aria-pressed={false}>
          {variant}
        </Button>
      ))}
    </div>
  );
}

function LongDialog() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Long dialog</Button>
      <Popup
        kind="dialog"
        open={open}
        onOpenChange={setOpen}
        onCancel={() => {}}
        title={LONG_WORD}
        description={`Die ${LONG_WORD} ändern`}
        footer={
          <>
            <Button variant="outline" onClick={close}>
              Ohne Speichern schließen
            </Button>
            <Button variant="outline" onClick={close}>
              Weitere Einstellungen
            </Button>
            <Button onClick={close}>Änderungen speichern</Button>
          </>
        }
      >
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="course">{LONG_WORD}</FieldLabel>
            <Input id="course" />
          </Field>
        </FieldGroup>
      </Popup>
    </>
  );
}

function LongQuestion() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Long question</Button>
      <Popup
        kind="question"
        open={open}
        onOpenChange={setOpen}
        title="Alles löschen?"
        action="Unwiderruflich löschen"
        destructive
        cancel="Behalten"
        onAction={() => setOpen(false)}
      />
    </>
  );
}

function ShorterList() {
  const [room, setRoom] = useState("b");
  const [rooms, setRooms] = useState(["a", "b", "c"]);
  return (
    <div className="flex flex-col items-start gap-2">
      <Popup
        kind="select"
        title="Room"
        value={room}
        onValueChange={setRoom}
        items={rooms.map((value) => ({ value, label: `Room ${value}` }))}
      />
      <Button variant="outline" onClick={() => setRooms(["a", "b"])}>
        Shorten the list
      </Button>
      <p>Value: {room}</p>
    </div>
  );
}

function DayField() {
  const [day, setDay] = useState("2026-12-30");
  return (
    <Label>
      Day
      <Input
        type="date"
        value={day}
        onChange={({ target }) => {
          if (target.value) setDay(target.value);
        }}
      />
    </Label>
  );
}

function PickedDay() {
  const [day, setDay] = useState<Date | undefined>(new Date(2026, 11, 30));
  return (
    <div>
      <Button variant="outline" onClick={() => setDay(new Date(2027, 1, 3))}>
        Exam
      </Button>
      <Calendar
        mode="single"
        selected={day}
        onSelect={setDay}
        defaultMonth={day}
      />
    </div>
  );
}

function ResettableForm() {
  const [sent, setSent] = useState("nothing");
  return (
    <form
      className="flex flex-col items-start gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        const isOn = new FormData(event.currentTarget).has("news");
        setSent(isOn ? "on" : "off");
      }}
    >
      <Label>
        <Checkbox name="news" defaultChecked />
        News
      </Label>
      <div className="flex gap-2">
        <Button type="reset" variant="outline">
          Reset
        </Button>
        <Button type="submit">Send</Button>
      </div>
      <p>Sent: {sent}</p>
    </form>
  );
}
