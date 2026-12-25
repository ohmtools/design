import { useState, type ReactNode } from "react";
import { Info, Settings, Settings2, Sigma } from "lucide-react";
import { AppShell } from "@/components/ohmtools/app-shell";
import { Area, type AreaSection } from "@/components/ohmtools/area";
import { LanguageTabs, languageName } from "@/components/ohmtools/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useArea } from "@/lib/ohmtools/open-state";

const LOCALES = ["de", "en"] as const;
const constants = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => (
    <p key={i} className="py-2">
      Constant {from + i}
    </p>
  ));

const Group = ({ children }: { children: ReactNode }) => (
  <section className="flex flex-col items-start gap-3 py-6">{children}</section>
);

export default function PanelsArea() {
  const [locale, setLocale] = useState<(typeof LOCALES)[number]>("en");
  const settings = useArea();
  const showConstants = () => settings.showSection("constants");

  const sections: AreaSection[] = [
    {
      key: "general",
      icon: Settings2,
      label: "General",
      value: languageName(locale),
      content: (
        <>
          <Group>
            <LanguageTabs locales={LOCALES} value={locale} onChange={setLocale} label="Language" />
          </Group>
          <Group>
            <Button variant="outline" onClick={showConstants}>
              Go to the constants
            </Button>
          </Group>
        </>
      ),
    },
    {
      key: "constants",
      icon: Sigma,
      label: "Constants",
      value: "2 changed",
      content: (
        <Group>
          {constants(1, 20)}
          <Label htmlFor="light">Speed of light</Label>
          <Input id="light" className="shrink-0" />
          {constants(21, 40)}
        </Group>
      ),
    },
    {
      key: "about",
      icon: Info,
      label: "About",
      value: <span className="font-mono">v1.2.3</span>,
      content: <Group>What this is</Group>,
    },
  ];

  return (
    <AppShell
      title="Area"
      brand={<span className="font-semibold">Area</span>}
      actions={
        <Button variant="ghost" size="icon" aria-label="Settings" onClick={() => settings.toggle()}>
          <Settings />
        </Button>
      }
    >
      <div className="p-4">
        <Button variant="outline" onClick={showConstants}>
          Show the constants
        </Button>
      </div>
      <Area state={settings} title="Settings" sections={sections} />
    </AppShell>
  );
}
