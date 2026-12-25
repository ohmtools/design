import { FlaskConical, Info, Languages, Settings } from "@lucide/solid";
import { createSignal, Repeat } from "solid-js";
import { AppShell } from "~/components/ohmtools/app-shell";
import { Area } from "~/components/ohmtools/area";
import { LanguageTabs } from "~/components/ohmtools/language-tabs";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { languageName } from "~/lib/ohmtools/language-name";
import { createArea } from "~/lib/ohmtools/open-state";

export default function PanelsArea() {
  const settings = createArea<"general" | "constants" | "about">();
  const [locale, setLocale] = createSignal<"de" | "en">("en");
  const Constants = (props: { from: number }) => (
    <Repeat count={20}>
      {(i) => <p class="flex h-11 items-center">Constant {props.from + i}</p>}
    </Repeat>
  );
  return (
    <AppShell
      locale={locale()}
      title="Area"
      brand="Area"
      actions={
        <Button
          variant="ghost"
          size="icon"
          aria-label="Settings"
          onClick={settings.toggle}
        >
          <Settings />
        </Button>
      }
    >
      <div class="p-4">
        <Button variant="outline" onClick={() => settings.show("constants")}>
          Show the constants
        </Button>
      </div>
      <Area
        {...settings.area}
        title="Settings"
        sections={[
          {
            value: "general",
            icon: Languages,
            label: "General",
            note: languageName(locale()),
            content: () => (
              <>
                <div class="py-6">
                  <LanguageTabs
                    label="Language"
                    locales={["de", "en"]}
                    value={locale()}
                    onValueChange={setLocale}
                  />
                </div>
                <div class="py-6">
                  <Button
                    variant="outline"
                    onClick={() => settings.show("constants")}
                  >
                    Go to the constants
                  </Button>
                </div>
              </>
            ),
          },
          {
            value: "constants",
            icon: FlaskConical,
            label: "Constants",
            note: "2 changed",
            content: () => (
              <div class="flex flex-col gap-4 py-6">
                <Constants from={1} />
                <Input aria-label="Speed of light" />
                <Constants from={21} />
              </div>
            ),
          },
          {
            value: "about",
            icon: Info,
            label: "About",
            note: <span class="font-mono">v1.2.3</span>,
            content: () => <p class="py-6">What this is</p>,
          },
        ]}
      />
    </AppShell>
  );
}
