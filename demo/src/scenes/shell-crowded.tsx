import { useState } from "react";
import { BookOpen, ChartLine, Languages, Map, Settings } from "lucide-react";
import { AppShell } from "@/components/ohmtools/app-shell";
import { Views } from "@/components/ohmtools/views";
import { Button } from "@/components/ui/button";

const VIEWS = [
  { value: "all", label: "All", german: "Alle" },
  { value: "diode", label: "Diode characteristic", german: "Diodenkennlinie" },
  { value: "transistor", label: "Bipolar transistor", german: "Bipolartransistor" },
  { value: "effect", label: "Field-effect transistor", german: "Feldeffekttransistor" },
];
const BUTTONS = { Measurement: ChartLine, Map, Guide: BookOpen, Settings };

export default function ShellCrowded() {
  const [view, setView] = useState("all");
  const [german, setGerman] = useState(false);
  return (
    <AppShell
      title="Semiconductors"
      brand={
        <span className="truncate text-base font-semibold compact:max-w-40">
          Semiconductors in the winter semester
        </span>
      }
      actions={
        <>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Language"
            onClick={() => setGerman(!german)}
          >
            <Languages />
          </Button>
          {Object.entries(BUTTONS).map(([label, Icon]) => (
            <Button key={label} variant="ghost" size="icon" aria-label={label}>
              <Icon />
            </Button>
          ))}
        </>
      }
    >
      <Views
        value={view}
        onValueChange={setView}
        items={VIEWS.map((one) => ({ ...one, label: german ? one.german : one.label }))}
        label="Components"
      />
      <p className="p-4">Content</p>
    </AppShell>
  );
}
