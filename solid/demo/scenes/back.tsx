import type { ComponentProps } from "@solidjs/web";
import { Info, Settings, SlidersHorizontal, Users } from "@lucide/solid";
import { createSignal, flush, For, onSettled, Show } from "solid-js";
import { AppShell } from "~/components/ohmtools/app-shell";
import { Area } from "~/components/ohmtools/area";
import { Page } from "~/components/ohmtools/page";
import { Panel } from "~/components/ohmtools/panel";
import { PopupDialog } from "~/components/ohmtools/popup-dialog";
import { PopupItem, PopupMenu } from "~/components/ohmtools/popup-menu";
import { PopupPopover } from "~/components/ohmtools/popup-popover";
import { PopupQuestion } from "~/components/ohmtools/popup-question";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { createArea, createPanels } from "~/lib/ohmtools/open-state";

const Outlined = (props: ComponentProps<"button">) => (
  <Button variant="outline" {...props} />
);

export default function Back() {
  const panels = createPanels<"groups">();
  const settings = createArea<"general" | "about">();
  const [help, setHelp] = createSignal(
    new URLSearchParams(location.search).has("help"),
  );
  const [toured, setToured] = createSignal(false);
  const [imports, setImports] = createSignal(false);
  const [cancelled, setCancelled] = createSignal(0);
  const [listsSubjects, setListsSubjects] = createSignal(false);
  const [asksToDelete, setAsksToDelete] = createSignal(false);
  const [asksToReset, setAsksToReset] = createSignal(false);
  let search!: HTMLInputElement;

  return (
    <AppShell
      locale="en"
      title="Back"
      brand="Back"
      actions={
        <>
          <Button
            {...panels.button("groups")}
            variant="ghost"
            size="icon"
            aria-label="Groups"
          >
            <Users />
          </Button>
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
        <p>The content</p>
        <p>{cancelled()} cancelled</p>
        <Input
          ref={(field) => (search = field)}
          aria-label="Search"
          onKeyDown={(event) => event.key === "Enter" && setHelp(true)}
        />
        <Outlined onClick={() => setHelp(true)}>Help</Outlined>
        <Show when={!toured()}>
          <Outlined
            onClick={() => {
              setToured(true);
              setHelp(true);
            }}
          >
            Start the tour
          </Outlined>
        </Show>
        <PopupMenu
          title="More"
          trigger={(trigger) => <Outlined {...trigger}>More</Outlined>}
        >
          <PopupItem onSelect={() => setHelp(true)}>Open the help</PopupItem>
          <PopupItem onSelect={() => setImports(true)}>Import a file</PopupItem>
        </PopupMenu>
        <Outlined onClick={() => setListsSubjects(true)}>Subjects</Outlined>
      </div>

      <Help
        open={help()}
        onClose={() => setHelp(false)}
        onSearch={() => {
          setHelp(false);
          // What the page covers takes no focus before it has closed.
          flush();
          search.focus();
        }}
      />
      <Groups
        {...panels.panel("groups")}
        onOpenSettings={() => settings.show()}
        onShowMap={() => {
          panels.hide("groups");
          history.pushState(null, "", "#map");
        }}
      />
      <Area
        {...settings.area}
        title="Settings"
        sections={[
          {
            value: "general",
            icon: SlidersHorizontal,
            label: "General",
            content: () => (
              <div class="flex flex-col items-start gap-4 py-6">
                <Outlined
                  onClick={() => {
                    settings.hide();
                    setAsksToDelete(true);
                  }}
                >
                  Delete all groups
                </Outlined>
                <Outlined onClick={() => setAsksToReset(true)}>Reset</Outlined>
              </div>
            ),
          },
          {
            value: "about",
            icon: Info,
            label: "About",
            content: () => <p class="py-6">Version 1.0</p>,
          },
        ]}
      />

      <PopupQuestion
        open={asksToReset()}
        title="Reset everything?"
        action="Reset all"
        onAction={() => {
          setAsksToReset(false);
          location.reload();
        }}
        cancel="Keep all"
        onCancel={() => setAsksToReset(false)}
      />
      <PopupQuestion
        open={asksToDelete()}
        title="Delete all groups?"
        destructive
        action="Delete them"
        onAction={() => setAsksToDelete(false)}
        cancel="Keep them"
        onCancel={() => setAsksToDelete(false)}
      />
      <PopupDialog
        page
        open={imports()}
        title="Import"
        onCancel={() => {
          setImports(false);
          setCancelled((count) => count + 1);
        }}
        footer={<Button onClick={() => setImports(false)}>Import now</Button>}
      >
        <p>Pick what to import.</p>
      </PopupDialog>
      <Subjects
        open={listsSubjects()}
        onClose={() => setListsSubjects(false)}
      />
    </AppShell>
  );
}

function Help(props: {
  open: boolean;
  onClose: () => void;
  onSearch: () => void;
}) {
  const [contacting, setContacting] = createSignal(false);
  return (
    <Page
      open={props.open}
      onClose={props.onClose}
      title={contacting() ? "Contact" : "Help"}
      onBack={contacting() ? () => setContacting(false) : undefined}
    >
      <Show when={!contacting()} fallback={<Message />}>
        <div class="flex flex-col items-start gap-4">
          <p>How it works</p>
          <Outlined onClick={() => setContacting(true)}>Contact us</Outlined>
          <Outlined onClick={props.onSearch}>Search instead</Outlined>
        </div>
      </Show>
    </Page>
  );
}

function Message() {
  let field!: HTMLInputElement;
  onSettled(() => field.focus());
  return (
    <Input
      ref={(element) => (field = element)}
      aria-label="Message"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || field.value === "") return;
        event.preventDefault();
        field.value = "";
      }}
    />
  );
}

function Groups(props: {
  open: boolean;
  order: number;
  onClose: () => void;
  onOpenSettings: () => void;
  onShowMap: () => void;
}) {
  const [showsRobotics, setShowsRobotics] = createSignal(false);
  const [shares, setShares] = createSignal(false);
  return (
    <Panel
      open={props.open}
      order={props.order}
      onClose={props.onClose}
      title={showsRobotics() ? "Robotics" : "Groups"}
      onBack={showsRobotics() ? () => setShowsRobotics(false) : undefined}
      storageKey="demo.back.groups"
    >
      <Show when={!showsRobotics()} fallback={<Robotics />}>
        <div class="flex flex-col items-start gap-4">
          <Outlined onClick={() => setShowsRobotics(true)}>
            Show Robotics
          </Outlined>
          <PopupPopover
            title="Share"
            open={shares()}
            onOpenChange={setShares}
            trigger={(trigger) => <Outlined {...trigger}>Share</Outlined>}
          >
            <a
              href="#shared"
              class="underline"
              onClick={() => setShares(false)}
            >
              Shared groups
            </a>
          </PopupPopover>
          <Outlined onClick={props.onOpenSettings}>Open the settings</Outlined>
          <Outlined onClick={props.onShowMap}>Show on the map</Outlined>
        </div>
      </Show>
    </Panel>
  );
}

function Robotics() {
  const [open, setOpen] = createSignal<"rename" | "update">();
  const [asksToDelete, setAsksToDelete] = createSignal(false);
  const [cancelled, setCancelled] = createSignal(0);
  return (
    <div class="flex flex-col items-start gap-4">
      <p>{cancelled()} renames cancelled</p>
      <Outlined onClick={() => setOpen("rename")}>Rename</Outlined>
      <Outlined onClick={() => setOpen("update")}>Update</Outlined>
      <PopupDialog
        open={open() === "rename"}
        title="Rename the group"
        onCancel={() => {
          setOpen(undefined);
          setCancelled((count) => count + 1);
        }}
        footer={<Button onClick={() => setOpen(undefined)}>Save</Button>}
      >
        <Outlined onClick={() => setAsksToDelete(true)}>
          Delete it instead
        </Outlined>
        <PopupQuestion
          open={asksToDelete()}
          title="Delete Robotics?"
          destructive
          action="Delete"
          onAction={() => setAsksToDelete(false)}
          cancel="Keep"
          onCancel={() => setAsksToDelete(false)}
        />
      </PopupDialog>
      <PopupDialog
        open={open() === "update"}
        title="An update has to be answered"
        footer={<Button onClick={() => setOpen(undefined)}>Done</Button>}
      />
    </div>
  );
}

function Subjects(props: { open: boolean; onClose: () => void }) {
  const [subjects, setSubjects] = createSignal(["Maths", "Physics"]);
  return (
    <PopupDialog
      open={props.open}
      title="All subjects"
      onCancel={props.onClose}
      footer={<Button onClick={props.onClose}>Close the list</Button>}
    >
      <For each={subjects()}>
        {(subject) => (
          <PopupMenu
            title={subject}
            trigger={(trigger) => <Outlined {...trigger}>{subject}</Outlined>}
          >
            <PopupItem
              onSelect={() =>
                setSubjects((all) => all.filter((other) => other !== subject))
              }
            >
              Delete {subject}
            </PopupItem>
          </PopupMenu>
        )}
      </For>
    </PopupDialog>
  );
}
