import {
  ArrowLeftRight,
  CalendarPlus,
  NotebookPen,
  Pencil,
  Trash2,
} from "@lucide/solid";
import { createSignal, createUniqueId, For, type ParentProps } from "solid-js";
import { LanguageTabs } from "~/components/ohmtools/language-tabs";
import { PopupSelect } from "~/components/ohmtools/popup-select";
import { Button } from "~/components/ui/button";
import { Calendar } from "~/components/ui/calendar";
import { Checkbox } from "~/components/ui/checkbox";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "~/components/ui/empty";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Separator } from "~/components/ui/separator";
import { Slider } from "~/components/ui/slider";
import { Switch } from "~/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { Textarea } from "~/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";
import { WORDS } from "~/lib/ohmtools/words";
import { WordsContext } from "~/lib/ohmtools/words-context";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { cn } from "~/lib/utils";

const ENGLISH = {
  language: "Language",
  page: "On the page",
  glass: "On the glass",
  save: "Save",
  example: "Example",
  later: "Later",
  cancel: "Cancel",
  delete: "Delete",
  help: "Help",
  locked: "Locked",
  addDate: "Add a date",
  download: "Download",
  edit: "Edit",
  swap: "Swap",
  swapHint: "Swap both functions",
  notes: "Notes",
  saved: "Saved",
  name: "Name",
  nameExample: "Ada Lovelace",
  nameHint: "As it appears on the timetable.",
  address: "Address",
  addressError: "That is not a web address.",
  semester: "Semester",
  day: "Day",
  start: "Start",
  remark: "Remark",
  onDemand: "Only on demand",
  everyWeek: "Every week",
  byItself: "By itself",
  exam: "Exam",
  notAnnounced: "Not yet announced",
  kinds: "Kinds",
  kind: {
    lecture: "Lecture",
    exercise: "Exercise",
    laboratory: "Laboratory",
    tutorial: "Tutorial",
    seminar: "Seminar",
    elective: "Elective",
  },
  scale: "Scale",
  linear: "Linear",
  logarithmic: "Logarithmic",
  subject: "Subject",
  fields: "Electromagnetic fields and waves in matter",
  maths: "Maths",
  room: "Room",
  pickRoom: "Pick a room",
  time: "Time",
  input: "Input",
  meaning: "Meaning",
  rectangle: "Rectangle of width 1",
  step: "Unit step",
  noTimetable: "No timetable yet",
  noTimetableHint: "Load one from the catalogue or start with an empty one.",
  openCatalogue: "Open the catalogue",
};

const GERMAN: typeof ENGLISH = {
  language: "Sprache",
  page: "Auf der Seite",
  glass: "Auf dem Glas",
  save: "Stundenplanänderungen übernehmen",
  example: "Beispielfunktion",
  later: "Später erinnern",
  cancel: "Abbrechen",
  delete: "Unwiderruflich löschen",
  help: "Hilfe",
  locked: "Gesperrt",
  addDate: "Einzeltermin hinzufügen",
  download: "Herunterladen",
  edit: "Bearbeiten",
  swap: "Vertauschen",
  swapHint: "Beide Funktionen vertauschen",
  notes: "Notizen",
  saved: "Gespeichert",
  name: "Name der Lehrveranstaltung",
  nameExample: "Grundlagen der Elektrotechnik",
  nameHint: "So, wie er im Stundenplan stehen soll.",
  address: "Adresse",
  addressError: "Das ist keine gültige Internetadresse.",
  semester: "Semester",
  day: "Tag",
  start: "Beginn",
  remark: "Bemerkung",
  onDemand: "Nur nach vorheriger Vereinbarung",
  everyWeek: "Jede Woche",
  byItself: "Von selbst",
  exam: "Prüfung",
  notAnnounced: "Noch nicht bekanntgegeben",
  kinds: "Veranstaltungsarten",
  kind: {
    lecture: "Vorlesung",
    exercise: "Übung",
    laboratory: "Praktikum",
    tutorial: "Tutorium",
    seminar: "Seminar",
    elective: "Wahlpflichtfach",
  },
  scale: "Skala",
  linear: "Linear",
  logarithmic: "Logarithmisch",
  subject: "Fach",
  fields: "Elektromagnetische Felder und Wellen in Materie",
  maths: "Mathematik",
  room: "Raum",
  pickRoom: "Raum auswählen",
  time: "Zeit",
  input: "Eingabe",
  meaning: "Bedeutung",
  rectangle: "Rechteck der Breite 1",
  step: "Sprungfunktion",
  noTimetable: "Noch kein Stundenplan",
  noTimetableHint: "Lade einen aus dem Katalog oder beginne mit einem leeren.",
  openCatalogue: "Katalog öffnen",
};

type Texts = typeof ENGLISH;
type Kind = keyof Texts["kind"];
const KINDS = Object.keys(ENGLISH.kind) as Kind[];
const LOCALES = ["en", "de"] as const;

export default function LookKit() {
  const [locale, setLocale] = createSignal<"en" | "de">("en");
  const [day, setDay] = createSignal("2026-12-10");
  const texts = () => (locale() === "de" ? GERMAN : ENGLISH);
  return (
    <WordsContext value={() => WORDS[locale()]}>
      <main lang={locale()} class="flex h-dvh flex-col text-sm">
        <h1 class="sr-only">Kit</h1>
        <div class="border-b p-4">
          <div class="w-60">
            <LanguageTabs
              label={texts().language}
              locales={LOCALES}
              value={locale()}
              onValueChange={setLocale}
            />
          </div>
        </div>
        <div class="relative min-h-0 flex-1 overflow-y-auto">
          <div class="grid grid-cols-1 items-start gap-6 p-4 compact:grid-cols-2">
            <Kit title={texts().page} texts={texts()} />
            <Kit
              title={texts().glass}
              texts={texts()}
              class="popup-glass rounded-lg"
            >
              <Calendar
                value={day()}
                onValueChange={setDay}
                class="w-full p-0"
              />
            </Kit>
          </div>
        </div>
      </main>
    </WordsContext>
  );
}

function Kit(
  props: ParentProps<{ title: string; texts: Texts; class?: string }>,
) {
  const id = createUniqueId();
  const [saved, setSaved] = createSignal(0);
  const [notes, setNotes] = createSignal(true);
  const [kinds, setKinds] = createSignal<Kind[]>(["lecture"]);
  const [scale, setScale] = createSignal("linear");
  const [subject, setSubject] = createSignal("fields");
  const [room, setRoom] = createSignal<string>();
  const [time, setTime] = createSignal(3);
  const save = () => setSaved((count) => count + 1);
  return (
    <section
      aria-labelledby={id}
      class={cn("flex flex-col gap-6 p-4", props.class)}
    >
      <h2 id={id} class="text-base font-medium">
        {props.title}
      </h2>

      <div class="flex flex-wrap items-center gap-2">
        <Button onClick={save}>{props.texts.save}</Button>
        <Button variant="outline">{props.texts.example}</Button>
        <Button variant="secondary">{props.texts.later}</Button>
        <Button variant="ghost">{props.texts.cancel}</Button>
        <Button variant="destructive">
          <Trash2 data-icon="inline-start" />
          {props.texts.delete}
        </Button>
        <Button variant="link">{props.texts.help}</Button>
        <Button variant="outline" disabled onClick={save}>
          {props.texts.locked}
        </Button>
        <Button variant="secondary" size="sm">
          <CalendarPlus data-icon="inline-start" />
          {props.texts.addDate}
        </Button>
        <Button variant="secondary" size="xs">
          {props.texts.download}
        </Button>
      </div>

      <div class="flex items-center gap-2">
        <Button variant="ghost" size="icon-sm" aria-label={props.texts.edit}>
          <Pencil />
        </Button>
        <Tooltip>
          <TooltipTrigger
            render={(trigger) => (
              <Button
                {...trigger}
                variant="outline"
                size="icon"
                aria-label={props.texts.swap}
              >
                <ArrowLeftRight />
              </Button>
            )}
          />
          <TooltipContent>{props.texts.swapHint}</TooltipContent>
        </Tooltip>
        <Separator orientation="vertical" />
        <Button
          variant="ghost"
          size="icon"
          aria-label={props.texts.notes}
          aria-pressed={notes() ? "true" : "false"}
          onClick={() => setNotes((shown) => !shown)}
        >
          <NotebookPen />
        </Button>
        <span role="status">
          {props.texts.saved}: {saved()}
        </span>
      </div>

      <Separator />

      <div class="flex flex-col gap-4">
        <Field>
          <FieldLabel>{props.texts.name}</FieldLabel>
          <Input placeholder={props.texts.nameExample} />
          <FieldDescription>{props.texts.nameHint}</FieldDescription>
        </Field>
        <Field invalid>
          <FieldLabel>{props.texts.address}</FieldLabel>
          <Input type="url" defaultValue="ohm" />
          <FieldError>{props.texts.addressError}</FieldError>
        </Field>
        <Field disabled>
          <FieldLabel>{props.texts.semester}</FieldLabel>
          <Input defaultValue="WS 2026/27" />
        </Field>
        <div class="grid grid-cols-2 gap-2">
          <Field>
            <FieldLabel>{props.texts.day}</FieldLabel>
            <Input type="date" defaultValue="2026-12-24" />
          </Field>
          <Field>
            <FieldLabel>{props.texts.start}</FieldLabel>
            <Input type="time" defaultValue="08:15" />
          </Field>
        </div>
        <Field>
          <FieldLabel>{props.texts.remark}</FieldLabel>
          <Textarea />
        </Field>
      </div>

      <div class="flex flex-col gap-4">
        <Label>
          <Checkbox />
          {props.texts.onDemand}
        </Label>
        <Label>
          <Checkbox defaultChecked />
          {props.texts.everyWeek}
        </Label>
        <div class="flex items-center gap-4">
          <Label>
            <Checkbox disabled />
            {props.texts.exam}
          </Label>
          <Label>{props.texts.notAnnounced}</Label>
        </div>
        <Label>
          <Switch defaultChecked />
          {props.texts.byItself}
        </Label>
      </div>

      <ToggleGroup
        aria-label={props.texts.kinds}
        value={kinds()}
        onValueChange={setKinds}
      >
        <For each={KINDS}>
          {(kind) => (
            <ToggleGroupItem value={kind}>
              {props.texts.kind[kind]}
            </ToggleGroupItem>
          )}
        </For>
      </ToggleGroup>

      <Tabs value={scale()} onValueChange={setScale}>
        <TabsList aria-label={props.texts.scale}>
          <TabsTrigger value="linear">{props.texts.linear}</TabsTrigger>
          <TabsTrigger value="logarithmic">
            {props.texts.logarithmic}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <div class="flex w-48 flex-col gap-3">
        <Label for={`${id}-subject`}>{props.texts.subject}</Label>
        <PopupSelect
          id={`${id}-subject`}
          title={props.texts.subject}
          value={subject()}
          onValueChange={setSubject}
          options={[
            { value: "fields", label: props.texts.fields },
            { value: "maths", label: props.texts.maths },
          ]}
        />
      </div>
      <div class="flex w-48 flex-col gap-3">
        <Label for={`${id}-room`}>{props.texts.room}</Label>
        <PopupSelect
          id={`${id}-room`}
          title={props.texts.room}
          value={room()}
          onValueChange={setRoom}
          placeholder={props.texts.pickRoom}
          options={[
            { value: "a101", label: "A 101" },
            { value: "b202", label: "B 202" },
          ]}
        />
      </div>

      <div class="flex flex-col gap-3">
        <p class="text-sm leading-snug font-medium">{props.texts.time}</p>
        <Slider
          aria-label={props.texts.time}
          min={0}
          max={10}
          step={1}
          value={time()}
          onValueChange={setTime}
          format={(value) => `t = ${value / 10} T`}
        />
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{props.texts.input}</TableHead>
            <TableHead>{props.texts.meaning}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell class="font-mono text-xs">rect(t)</TableCell>
            <TableCell class="whitespace-normal">
              {props.texts.rectangle}
            </TableCell>
          </TableRow>
          <TableRow>
            <TableCell class="font-mono text-xs">
              sigma(t), u(t), step(t)
            </TableCell>
            <TableCell class="whitespace-normal">{props.texts.step}</TableCell>
          </TableRow>
        </TableBody>
      </Table>

      <Empty class="p-0">
        <EmptyHeader>
          <EmptyTitle>{props.texts.noTimetable}</EmptyTitle>
          <EmptyDescription>{props.texts.noTimetableHint}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="secondary">{props.texts.openCatalogue}</Button>
        </EmptyContent>
      </Empty>

      {props.children}
    </section>
  );
}
