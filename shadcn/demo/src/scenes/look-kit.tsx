import { useId, useState, type ReactNode } from "react";
import { de, enUS } from "react-day-picker/locale";
import { CalendarPlus, NotebookPen, Pencil, Shuffle, Trash2 } from "lucide-react";
import { Popup } from "@/components/ohmtools/popup";
import { LanguageTabs } from "@/components/ohmtools/settings";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Slider, Table, TableCell, TableHead, TableRow } from "./look-parts";

const LOCALES = ["en", "de"] as const;
type Locale = (typeof LOCALES)[number];

const TEXTS = {
  en: {
    calendar: enUS,
    language: "Language",
    page: "On the page",
    glass: "On the glass",
    save: "Save",
    saved: "Saved",
    example: "Example",
    later: "Later",
    cancel: "Cancel",
    remove: "Delete",
    help: "Help",
    locked: "Locked",
    small: "Add a date",
    tiny: "Download",
    edit: "Edit",
    swap: "Swap",
    swapTip: "Swap both functions",
    notes: "Notes",
    name: "Name",
    namePlaceholder: "Ada Lovelace",
    nameHint: "As it appears on the timetable.",
    address: "Address",
    addressError: "That is not a web address.",
    fixed: "Semester",
    day: "Day",
    start: "Start",
    remark: "Remark",
    onDemand: "Only on demand",
    weekly: "Every week",
    exam: "Exam",
    examLater: "Not yet announced",
    kinds: "Kinds",
    kindNames: ["Lecture", "Exercise", "Laboratory", "Tutorial", "Seminar", "Elective"],
    scale: "Scale",
    scales: ["Linear", "Logarithmic"],
    subject: "Subject",
    subjects: ["Electromagnetic fields and waves in matter", "Maths"],
    room: "Room",
    roomPlaceholder: "Pick a room",
    time: "Time",
    table: ["Input", "Meaning"],
    rows: [
      ["rect(t)", "Rectangle of width 1"],
      ["sigma(t), u(t), step(t)", "Unit step"],
    ],
    empty: "No timetable yet",
    emptyHint: "Load one from the catalogue or start with an empty one.",
    emptyAction: "Open the catalogue",
  },
  de: {
    calendar: de,
    language: "Sprache",
    page: "Auf der Seite",
    glass: "Auf dem Glas",
    save: "Stundenplanänderungen übernehmen",
    saved: "Gespeichert",
    example: "Beispielfunktion",
    later: "Später erinnern",
    cancel: "Abbrechen",
    remove: "Unwiderruflich löschen",
    help: "Hilfe",
    locked: "Gesperrt",
    small: "Einzeltermin hinzufügen",
    tiny: "Herunterladen",
    edit: "Bearbeiten",
    swap: "Vertauschen",
    swapTip: "Beide Funktionen vertauschen",
    notes: "Notizen",
    name: "Name der Lehrveranstaltung",
    namePlaceholder: "Grundlagen der Elektrotechnik",
    nameHint: "So, wie er im Stundenplan stehen soll.",
    address: "Adresse",
    addressError: "Das ist keine gültige Internetadresse.",
    fixed: "Semester",
    day: "Tag",
    start: "Beginn",
    remark: "Bemerkung",
    onDemand: "Nur nach vorheriger Vereinbarung",
    weekly: "Jede Woche",
    exam: "Prüfung",
    examLater: "Noch nicht bekanntgegeben",
    kinds: "Veranstaltungsarten",
    kindNames: ["Vorlesung", "Übung", "Praktikum", "Tutorium", "Seminar", "Wahlpflichtfach"],
    scale: "Skala",
    scales: ["Linear", "Logarithmisch"],
    subject: "Fach",
    subjects: ["Elektromagnetische Felder und Wellen in Materie", "Mathematik"],
    room: "Raum",
    roomPlaceholder: "Raum auswählen",
    time: "Zeit",
    table: ["Eingabe", "Bedeutung"],
    rows: [
      ["rect(t)", "Rechteck der Breite 1"],
      ["sigma(t), u(t), step(t)", "Sprungfunktion"],
    ],
    empty: "Noch kein Stundenplan",
    emptyHint: "Lade einen aus dem Katalog oder beginne mit einem leeren.",
    emptyAction: "Katalog öffnen",
  },
} as const;
type Texts = (typeof TEXTS)[Locale];

export default function LookKit() {
  const [locale, setLocale] = useState<Locale>("en");
  const m = TEXTS[locale];
  return (
    <TooltipProvider>
      <main lang={locale} className="flex h-dvh flex-col text-sm">
        <h1 className="sr-only">Kit</h1>
        <div className="border-b p-4">
          <LanguageTabs locales={LOCALES} value={locale} onChange={setLocale} label={m.language} />
        </div>
        <div className="relative grid min-h-0 flex-1 gap-6 overflow-y-auto p-4 compact:grid-cols-2">
          <Kit name={m.page} m={m} />
          <Kit name={m.glass} m={m} className="popup-glass rounded-lg">
            <Days m={m} />
          </Kit>
        </div>
      </main>
    </TooltipProvider>
  );
}

function Kit({
  name,
  m,
  className = "",
  children,
}: {
  name: string;
  m: Texts;
  className?: string;
  children?: ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={`${id}-title`}
      className={`flex min-w-0 flex-col gap-6 p-4 ${className}`}
    >
      <h2 id={`${id}-title`} className="text-base font-medium">
        {name}
      </h2>
      <Buttons m={m} />
      <Separator />
      <Fields m={m} />
      <Checkboxes m={m} />
      <Choices m={m} />
      <TimeSlider m={m} />
      <Table>
        <thead>
          <TableRow>
            {m.table.map((head) => (
              <TableHead key={head}>{head}</TableHead>
            ))}
          </TableRow>
        </thead>
        <tbody>
          {m.rows.map(([input, meaning]) => (
            <TableRow key={input}>
              <TableCell className="font-mono text-xs">{input}</TableCell>
              <TableCell className="whitespace-normal">{meaning}</TableCell>
            </TableRow>
          ))}
        </tbody>
      </Table>
      <Empty className="px-0">
        <EmptyHeader>
          <EmptyTitle>{m.empty}</EmptyTitle>
          <EmptyDescription>{m.emptyHint}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="secondary">{m.emptyAction}</Button>
        </EmptyContent>
      </Empty>
      {children}
    </section>
  );
}

function Buttons({ m }: { m: Texts }) {
  const [saved, setSaved] = useState(0);
  const [notes, setNotes] = useState(true);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => setSaved(saved + 1)}>{m.save}</Button>
        <Button variant="outline">{m.example}</Button>
        <Button variant="secondary">{m.later}</Button>
        <Button variant="ghost">{m.cancel}</Button>
        <Button variant="destructive">
          <Trash2 data-icon="inline-start" />
          {m.remove}
        </Button>
        <Button variant="link">{m.help}</Button>
        <Button variant="outline" disabled onClick={() => setSaved(saved + 1)}>
          {m.locked}
        </Button>
        <Button variant="secondary" size="sm">
          <CalendarPlus data-icon="inline-start" />
          {m.small}
        </Button>
        <Button variant="secondary" size="xs">
          {m.tiny}
        </Button>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon-sm" aria-label={m.edit}>
          <Pencil />
        </Button>
        <Tooltip>
          <TooltipTrigger render={<Button variant="outline" size="icon" aria-label={m.swap} />}>
            <Shuffle />
          </TooltipTrigger>
          <TooltipContent>{m.swapTip}</TooltipContent>
        </Tooltip>
        <Separator orientation="vertical" />
        <Button
          variant="ghost"
          size="icon"
          aria-label={m.notes}
          aria-pressed={notes}
          className="aria-pressed:bg-accent aria-pressed:hover:bg-accent dark:aria-pressed:hover:bg-accent"
          onClick={() => setNotes(!notes)}
        >
          <NotebookPen />
        </Button>
        <span role="status">
          {m.saved}: {saved}
        </span>
      </div>
    </div>
  );
}

function Fields({ m }: { m: Texts }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-4">
      <Field>
        <FieldLabel htmlFor={`${id}-name`}>{m.name}</FieldLabel>
        <Input id={`${id}-name`} placeholder={m.namePlaceholder} />
        <FieldDescription>{m.nameHint}</FieldDescription>
      </Field>
      <Field data-invalid>
        <FieldLabel htmlFor={`${id}-address`}>{m.address}</FieldLabel>
        <Input
          id={`${id}-address`}
          defaultValue="ohm"
          aria-invalid
          aria-describedby={`${id}-error`}
        />
        <FieldError id={`${id}-error`}>{m.addressError}</FieldError>
      </Field>
      <Field data-disabled>
        <FieldLabel htmlFor={`${id}-fixed`}>{m.fixed}</FieldLabel>
        <Input id={`${id}-fixed`} defaultValue="WS 2026/27" disabled />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field>
          <FieldLabel htmlFor={`${id}-day`}>{m.day}</FieldLabel>
          <Input id={`${id}-day`} type="date" defaultValue="2026-12-24" />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-start`}>{m.start}</FieldLabel>
          <Input id={`${id}-start`} type="time" defaultValue="08:15" />
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor={`${id}-remark`}>{m.remark}</FieldLabel>
        <Textarea id={`${id}-remark`} />
      </Field>
    </div>
  );
}

function Checkboxes({ m }: { m: Texts }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      {[
        { key: "demand", label: m.onDemand },
        { key: "weekly", label: m.weekly, defaultChecked: true },
        { key: "exam", label: m.exam, disabled: true },
      ].map(({ key, label, ...box }) => (
        <div key={key} className="flex items-center gap-2">
          <Checkbox id={`${id}-${key}`} {...box} />
          <Label htmlFor={`${id}-${key}`}>{label}</Label>
          {key === "exam" && <Label>{m.examLater}</Label>}
        </div>
      ))}
    </div>
  );
}

function Choices({ m }: { m: Texts }) {
  const id = useId();
  const [subject, setSubject] = useState("0");
  const [room, setRoom] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-4">
      <ToggleGroup
        aria-label={m.kinds}
        variant="outline"
        size="sm"
        multiple
        defaultValue={["0"]}
        className="flex-wrap"
      >
        {m.kindNames.map((kind, i) => (
          <ToggleGroupItem key={i} value={String(i)}>
            {kind}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <Tabs defaultValue="0">
        <TabsList aria-label={m.scale}>
          {m.scales.map((scale, i) => (
            <TabsTrigger key={i} value={String(i)}>
              {scale}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <Field className="w-48">
        <FieldLabel htmlFor={`${id}-subject`}>{m.subject}</FieldLabel>
        <Popup
          kind="select"
          id={`${id}-subject`}
          title={m.subject}
          value={subject}
          onValueChange={setSubject}
          items={m.subjects.map((label, i) => ({ value: String(i), label }))}
        />
      </Field>
      <Field className="w-48">
        <FieldLabel htmlFor={`${id}-room`}>{m.room}</FieldLabel>
        <Popup
          kind="select"
          id={`${id}-room`}
          title={m.room}
          placeholder={m.roomPlaceholder}
          value={room}
          onValueChange={setRoom}
          items={["A 101", "B 202"].map((value) => ({ value, label: value }))}
        />
      </Field>
    </div>
  );
}

function TimeSlider({ m }: { m: Texts }) {
  const [time, setTime] = useState(0);
  return (
    <Slider
      min={0}
      max={10}
      value={time}
      onValueChange={setTime}
      aria-label={m.time}
      aria-valuetext={`t = ${time / 10} T`}
    />
  );
}

function Days({ m }: { m: Texts }) {
  const [day, setDay] = useState<Date | undefined>(new Date(2026, 11, 10));
  return (
    <Calendar
      mode="single"
      showWeekNumber
      ISOWeek
      locale={m.calendar}
      defaultMonth={new Date(2026, 11, 1)}
      selected={day}
      onSelect={setDay}
      className="p-0"
    />
  );
}
