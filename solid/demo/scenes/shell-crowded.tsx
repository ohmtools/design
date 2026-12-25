import { BookOpen, Languages, Map, Ruler, Settings } from "@lucide/solid";
import { createSignal } from "solid-js";
import { AppShell } from "~/components/ohmtools/app-shell";
import { Views } from "~/components/ohmtools/views";
import { Button } from "~/components/ui/button";

const COMPONENTS = {
  all: ["All", "Alle"],
  diode: ["Diode characteristic", "Diodenkennlinie"],
  bipolar: ["Bipolar transistor", "Bipolartransistor"],
  field: ["Field-effect transistor", "Feldeffekttransistor"],
} as const;

export default function ShellCrowded() {
  const [german, setGerman] = createSignal(false);
  const [picked, setPicked] = createSignal("all");
  const views = () =>
    Object.entries(COMPONENTS).map(([value, labels]) => ({
      value,
      label: labels[german() ? 1 : 0],
    }));
  return (
    <AppShell
      locale={german() ? "de" : "en"}
      title="Semiconductors"
      brand={
        <span class="truncate text-base font-semibold compact:max-w-40">
          Semiconductors in the winter semester
        </span>
      }
      actions={
        <>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Language"
            onClick={() => setGerman((german) => !german)}
          >
            <Languages />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Measurement">
            <Ruler />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Map">
            <Map />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Guide">
            <BookOpen />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Settings">
            <Settings />
          </Button>
        </>
      }
    >
      <Views
        label="Components"
        views={views()}
        value={picked()}
        onValueChange={setPicked}
      />
      <p class="p-4">Content</p>
    </AppShell>
  );
}
