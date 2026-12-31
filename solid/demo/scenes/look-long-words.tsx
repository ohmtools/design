import { CalendarPlus, SlidersHorizontal, University } from "@lucide/solid";
import { createSignal } from "solid-js";
import { AppShell } from "~/components/ohmtools/app-shell";
import { Area } from "~/components/ohmtools/area";
import { Expand } from "~/components/ohmtools/expand";
import { PopupDialog } from "~/components/ohmtools/popup-dialog";
import { PopupItem, PopupMenu } from "~/components/ohmtools/popup-menu";
import { PopupQuestion } from "~/components/ohmtools/popup-question";
import { PopupSelect } from "~/components/ohmtools/popup-select";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import {
  Empty,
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
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";
import { createArea } from "~/lib/ohmtools/open-state";
import { toast } from "~/lib/ohmtools/toasts";

const WORD = "Rindfleischetikettierungsüberwachungsaufgabenübertragungsgesetz";
const LINE =
  "Alle Termine des Wintersemesters unwiderruflich aus dem Stundenplan löschen";

/** German at its worst, wherever an app can put a text */
export default function LongWords() {
  const settings = createArea<"school">();
  const [asks, setAsks] = createSignal(false);
  const [edits, setEdits] = createSignal(false);
  const [room, setRoom] = createSignal("long");
  const Room = () => (
    <PopupSelect
      title="Raum"
      value={room()}
      onValueChange={setRoom}
      options={[
        { value: "long", label: WORD },
        { value: "line", label: LINE },
      ]}
    />
  );
  return (
    <AppShell
      locale="de"
      title="Lange Wörter"
      brand={<span class="truncate">{WORD}</span>}
      actions={
        <Button
          variant="ghost"
          size="icon"
          aria-label="Einstellungen"
          onClick={settings.toggle}
        >
          <SlidersHorizontal />
        </Button>
      }
    >
      <div class="flex flex-col items-start gap-4 p-4">
        <Button
          variant="outline"
          onClick={() =>
            toast(WORD, {
              description: WORD,
              duration: Infinity,
              action: { label: "Rückgängig", onAction: () => {} },
            })
          }
        >
          Melden
        </Button>
        <Button variant="outline" onClick={() => setAsks(true)}>
          Fragen
        </Button>
        <Button variant="outline" onClick={() => setEdits(true)}>
          Bearbeiten
        </Button>
        <PopupMenu
          title={WORD}
          trigger={(trigger) => (
            <Button variant="outline" {...trigger}>
              Menü
            </Button>
          )}
        >
          <PopupItem onSelect={() => {}}>{WORD}</PopupItem>
          <PopupItem onSelect={() => {}}>{LINE}</PopupItem>
        </PopupMenu>
        <Button>
          <CalendarPlus />
          {LINE}
        </Button>
        <Button>{WORD}</Button>
        <Button variant="outline" size="sm">
          {LINE}
        </Button>
        <ToggleGroup aria-label="Arten">
          <ToggleGroupItem value="line">{LINE}</ToggleGroupItem>
          <ToggleGroupItem value="word">{WORD}</ToggleGroupItem>
          <ToggleGroupItem value="short">Übung</ToggleGroupItem>
        </ToggleGroup>
        <Label>
          <Checkbox />
          {LINE}
        </Label>
        <Label>
          <Checkbox />
          {WORD}
        </Label>
        <Expand title={WORD}>{LINE}</Expand>
        <Field invalid>
          <FieldLabel>{WORD}</FieldLabel>
          <Input />
          <FieldDescription>{WORD}</FieldDescription>
          <FieldError>{WORD}</FieldError>
        </Field>
        <Input type="file" aria-label="Stundenplan" />
        <Room />
        <Empty class="p-0">
          <EmptyHeader>
            <EmptyTitle>{WORD}</EmptyTitle>
            <EmptyDescription>{WORD}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
      <PopupDialog
        open={edits()}
        title={WORD}
        description={WORD}
        onCancel={() => setEdits(false)}
        footer={<Button onClick={() => setEdits(false)}>{LINE}</Button>}
      >
        <p>{WORD}</p>
        <Room />
      </PopupDialog>
      <PopupQuestion
        open={asks()}
        title={WORD}
        description={WORD}
        destructive
        action={LINE}
        onAction={() => setAsks(false)}
        cancel="Behalten"
        onCancel={() => setAsks(false)}
      />
      <Area
        {...settings.area}
        title="Einstellungen"
        sections={[
          {
            value: "school",
            icon: University,
            label: "Hochschule",
            note: "Technische Hochschule Nürnberg Georg Simon Ohm, Elektrotechnik",
            content: () => <p class="py-6">{WORD}</p>,
          },
        ]}
      />
    </AppShell>
  );
}
