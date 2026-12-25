import {
  Map as MapIcon,
  NotebookPen,
  Plus,
  Settings,
  Users,
} from "@lucide/solid";
import { createSignal, For, Repeat, Show } from "solid-js";
import { AppShell } from "~/components/ohmtools/app-shell";
import { Area } from "~/components/ohmtools/area";
import { Panel } from "~/components/ohmtools/panel";
import { PopupItem, PopupMenu } from "~/components/ohmtools/popup-menu";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import { createArea, createPanels } from "~/lib/ohmtools/open-state";

const PANELS = [
  { key: "groups", label: "Groups", icon: Users },
  { key: "notes", label: "Notes", icon: NotebookPen },
  { key: "map", label: "Map", icon: MapIcon },
] as const;

export default function Panels() {
  const panels = createPanels<"groups" | "notes" | "map">({ atMost: 2 });
  const settings = createArea<"about" | "constants">();
  const [count, setCount] = createSignal(0);
  const [groups, setGroups] = createSignal(40);
  const [group, setGroup] = createSignal<number>();
  let note: HTMLTextAreaElement | undefined;

  const Group = (props: { number: number }) => (
    <Button
      variant="ghost"
      class="h-11 shrink-0"
      onClick={() => setGroup(props.number)}
    >
      Group {props.number}
    </Button>
  );
  const Lines = (props: { from: number; to: number }) => (
    <Repeat count={props.to - props.from + 1}>
      {(i) => (
        <p class="flex h-11 shrink-0 items-center">Line {props.from + i}</p>
      )}
    </Repeat>
  );

  return (
    <AppShell
      locale="en"
      title="Panels"
      brand="Panels"
      actions={
        <>
          <For each={PANELS}>
            {({ key, label, icon: Icon }) => (
              <Button
                {...panels.button(key)}
                variant="ghost"
                size="icon"
                aria-label={label}
              >
                <Icon />
              </Button>
            )}
          </For>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Settings"
            onClick={settings.toggle}
          >
            <Settings />
          </Button>
        </>
      }
    >
      <div class="flex flex-col items-start gap-4 p-4">
        <p>Count: {count()}</p>
        <Button
          variant="outline"
          onClick={() => setCount((count) => count + 1)}
        >
          Add one
        </Button>
        <PopupMenu
          title="Actions"
          trigger={(trigger) => (
            <Button variant="outline" {...trigger}>
              Actions
            </Button>
          )}
        >
          <PopupItem onSelect={() => setCount((count) => count + 10)}>
            Add ten
          </PopupItem>
        </PopupMenu>
        <Button
          variant="outline"
          onClick={() => {
            panels.show("notes");
            panels.show("groups");
          }}
        >
          Notes, then groups
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            panels.show("notes", { still: true });
            note?.focus();
          }}
        >
          Write a note
        </Button>
      </div>
      <Panel
        {...panels.panel("groups")}
        title={group() === undefined ? "Groups" : `Group ${group()}`}
        subtitle={group() === undefined ? `${groups()} groups` : "Groups"}
        width={{ min: 300, max: 560, initial: 400 }}
        storageKey="demo.panels.groups"
        onBack={group() === undefined ? undefined : () => setGroup(undefined)}
        actions={
          <Show when={group() === undefined}>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Add a group"
              onClick={() => setGroups((groups) => groups + 1)}
            >
              <Plus />
            </Button>
          </Show>
        }
      >
        <Show
          when={group() === undefined}
          fallback={
            <Repeat count={40}>
              {(i) => (
                <p class="flex h-11 shrink-0 items-center">Member {i + 1}</p>
              )}
            </Repeat>
          }
        >
          <Repeat count={20}>{(i) => <Group number={i + 1} />}</Repeat>
          <Button
            variant="outline"
            class="h-11 shrink-0"
            onClick={() => panels.show("notes")}
          >
            Show the notes
          </Button>
          <Button
            variant="outline"
            class="h-11 shrink-0"
            onClick={() => settings.show("constants")}
          >
            Show the constants
          </Button>
          <Repeat count={groups() - 20}>
            {(i) => <Group number={i + 21} />}
          </Repeat>
        </Show>
      </Panel>
      <Panel
        {...panels.panel("notes")}
        title="Notes"
        storageKey="demo.panels.notes"
      >
        <Lines from={1} to={20} />
        <label class="flex flex-col gap-2">
          Note
          <Textarea ref={(element) => (note = element)} />
        </label>
        <Lines from={21} to={40} />
      </Panel>
      <Panel {...panels.panel("map")} title="Map" storageKey="demo.panels.map">
        <p class="sticky top-0 z-20 bg-background">Where everything is</p>
      </Panel>
      <Area
        {...settings.area}
        title="Settings"
        sections={[
          {
            value: "about",
            icon: Users,
            label: "About",
            content: () => <p class="py-6">What this is</p>,
          },
          {
            value: "constants",
            icon: Plus,
            label: "Constants",
            content: () => <p class="py-6">c = 3</p>,
          },
        ]}
      />
    </AppShell>
  );
}
