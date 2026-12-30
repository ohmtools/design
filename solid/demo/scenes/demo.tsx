import {
  EllipsisVertical,
  Info,
  Languages,
  type LucideIcon,
  NotebookPen,
  Settings,
  Users,
} from "@lucide/solid";
import { createSignal, Match, omit, Repeat, Switch } from "solid-js";
import { AppShell } from "~/components/ohmtools/app-shell";
import { Area } from "~/components/ohmtools/area";
import { Expand } from "~/components/ohmtools/expand";
import { LanguageTabs } from "~/components/ohmtools/language-tabs";
import { PageEditor } from "~/components/ohmtools/page-editor";
import { Panel } from "~/components/ohmtools/panel";
import { PopupDialog } from "~/components/ohmtools/popup-dialog";
import { PopupItem, PopupMenu } from "~/components/ohmtools/popup-menu";
import { PopupPopover } from "~/components/ohmtools/popup-popover";
import { PopupQuestion } from "~/components/ohmtools/popup-question";
import { PopupSelect } from "~/components/ohmtools/popup-select";
import { ViewControls } from "~/components/ohmtools/view-controls";
import { Views } from "~/components/ohmtools/views";
import { Button, type ButtonProps } from "~/components/ui/button";
import { Field, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { languageName } from "~/lib/ohmtools/language-name";
import { createArea, createPanels } from "~/lib/ohmtools/open-state";
import { toast } from "~/lib/ohmtools/toasts";

const VIEWS = ["Popups", "Text"].map((label) => ({ value: label, label }));
const SIZES = ["Small", "Medium", "Large"].map((label) => ({
  value: label,
  label,
}));

export default function Demo() {
  const [view, setView] = createSignal("Popups");
  const panels = createPanels<"groups" | "notes">({ atMost: 2 });
  const settings = createArea<"general" | "about">();
  const [locale, setLocale] = createSignal<"de" | "en">("en");

  return (
    <AppShell
      locale={locale()}
      title="Demo"
      brand={
        <span class="truncate font-heading text-base font-semibold">Demo</span>
      }
      actions={
        <>
          <Action
            {...panels.button("groups")}
            aria-label="Groups"
            icon={Users}
          />
          <Action
            {...panels.button("notes")}
            aria-label="Notes"
            icon={NotebookPen}
          />
          <Action
            onClick={() => settings.toggle()}
            aria-label="Settings"
            icon={Settings}
          />
        </>
      }
    >
      <Views
        label="Views"
        views={VIEWS}
        value={view()}
        onValueChange={setView}
      />
      <ViewControls>
        <span>{view() === "Text" ? "Thirty paragraphs" : "Seven groups"}</span>
      </ViewControls>
      <Switch>
        <Match when={view() === "Popups"}>
          <Popups />
        </Match>
        <Match when={view() === "Text"}>
          <Text />
        </Match>
      </Switch>

      <Panel
        {...panels.panel("groups")}
        title="Groups"
        storageKey="demo.groups"
      >
        <PopupMenu
          title="Group actions"
          trigger={(trigger) => (
            <Button
              {...trigger}
              variant="ghost"
              size="icon"
              class="self-start"
              aria-label="Group actions"
            >
              <EllipsisVertical />
            </Button>
          )}
        >
          <PopupItem onSelect={() => toast.success("Group copied")}>
            Copy the group
          </PopupItem>
        </PopupMenu>
      </Panel>
      <Panel {...panels.panel("notes")} title="Notes" storageKey="demo.notes">
        <Field>
          <FieldLabel>Note</FieldLabel>
          <Input />
        </Field>
      </Panel>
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
              <div class="py-6">
                <LanguageTabs
                  label="Language"
                  locales={["de", "en"]}
                  value={locale()}
                  onValueChange={setLocale}
                />
              </div>
            ),
          },
          {
            value: "about",
            icon: Info,
            label: "About",
            content: () => (
              <div class="py-6">
                <a
                  href="https://github.com/ohmtools/design"
                  class="text-sm font-medium underline underline-offset-4"
                >
                  Source code
                </a>
              </div>
            ),
          },
        ]}
      />
    </AppShell>
  );
}

function Popups() {
  const [name, setName] = createSignal("Ada");
  const [items, setItems] = createSignal(3);
  const [size, setSize] = createSignal("Medium");
  const [open, setOpen] = createSignal<"new" | "delete">();
  const close = () => setOpen(undefined);

  const deleteOne = () => {
    setItems((items) => items - 1);
    toast.success("Item deleted", {
      action: { label: "Undo", onAction: () => setItems((items) => items + 1) },
    });
  };
  const create = () => {
    setItems((items) => items + 1);
    close();
  };
  const deleteAll = () => {
    setItems(0);
    close();
  };
  const cancel = () => {
    close();
    toast("Cancelled");
  };

  return (
    <div class="flex min-h-0 flex-1 flex-col items-start gap-4 overflow-y-auto p-4">
      <PageEditor title="Edit the name" summary={`Hello ${name()}`}>
        <Field>
          <FieldLabel>Name</FieldLabel>
          <Input value={name()} onValueChange={setName} />
        </Field>
      </PageEditor>
      <p>{items()} items</p>
      <PopupMenu
        title="Actions"
        trigger={(trigger) => (
          <Button {...trigger} variant="outline">
            Actions
          </Button>
        )}
      >
        <PopupItem disabled={items() === 0} onSelect={deleteOne}>
          Delete an item
        </PopupItem>
        <PopupItem onSelect={() => setOpen("delete")}>Delete all</PopupItem>
      </PopupMenu>
      <PopupSelect
        title="Size"
        class="w-40"
        value={size()}
        onValueChange={setSize}
        options={SIZES}
      />
      <PopupPopover
        title="Details"
        trigger={(trigger) => (
          <Button {...trigger} variant="outline">
            Details
          </Button>
        )}
      >
        <p>Room 101</p>
      </PopupPopover>
      <Button variant="outline" onClick={() => setOpen("new")}>
        New item
      </Button>
      <Expand title="More">What was folded away</Expand>

      <PopupDialog
        title="New item"
        open={open() === "new"}
        onCancel={cancel}
        footer={<Button onClick={create}>Create</Button>}
      >
        <Field>
          <FieldLabel>Item</FieldLabel>
          <Input />
        </Field>
      </PopupDialog>
      <PopupQuestion
        title="Delete all items?"
        open={open() === "delete"}
        destructive
        action="Delete"
        onAction={deleteAll}
        cancel="Keep"
        onCancel={close}
      />
    </div>
  );
}

const Text = () => (
  <section
    aria-label="Long text"
    tabindex="0"
    class="min-h-0 flex-1 overflow-y-auto p-4"
  >
    <Repeat count={30}>{(i) => <p class="my-4">Paragraph {i + 1}</p>}</Repeat>
  </section>
);

const Action = (props: ButtonProps & { icon: LucideIcon }) => {
  const rest = omit(props, "icon");
  return (
    <Button variant="ghost" size="icon" {...rest}>
      <props.icon />
    </Button>
  );
};
