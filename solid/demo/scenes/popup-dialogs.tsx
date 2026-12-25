import type { JSX } from "@solidjs/web";
import { createSignal, For, onSettled } from "solid-js";
import { AppShell } from "~/components/ohmtools/app-shell";
import { PopupDialog } from "~/components/ohmtools/popup-dialog";
import { PopupItem, PopupMenu } from "~/components/ohmtools/popup-menu";
import { PopupPopover } from "~/components/ohmtools/popup-popover";
import { PopupQuestion } from "~/components/ohmtools/popup-question";
import { PopupSelect } from "~/components/ohmtools/popup-select";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";

const SIZES = ["Small", "Medium", "Large"].map((value) => ({
  value,
  label: value,
}));

const Lines = () => (
  <div class="flex flex-col gap-4">
    <For each={Array.from({ length: 40 }, (_, i) => i + 1)}>
      {(n) => <p>Line {n}</p>}
    </For>
  </div>
);

const Field = (props: {
  id: string;
  label: string;
  value?: string;
  ref?: (field: HTMLInputElement) => void;
}) => (
  <div class="flex flex-col gap-2">
    <Label for={props.id}>{props.label}</Label>
    <Input id={props.id} defaultValue={props.value} ref={props.ref} />
  </div>
);

function Search() {
  let field!: HTMLInputElement;
  onSettled(() => field.focus());
  return <Input aria-label="Search" ref={field} />;
}

export default function PopupDialogs() {
  const [cancelled, setCancelled] = createSignal(0);
  const [saved, setSaved] = createSignal(0);
  const [deleted, setDeleted] = createSignal(0);
  const [shown, setShown] = createSignal<string>();
  const [nested, setNested] = createSignal<string>();
  const [settings, setSettings] = createSignal(false);
  const [locked, setLocked] = createSignal(false);
  const [resets, setResets] = createSignal(false);
  const [size, setSize] = createSignal("Medium");
  let secondName: HTMLInputElement | undefined;

  const cancel = () => {
    setCancelled((count) => count + 1);
    setShown(undefined);
  };
  const cancelNested = () => {
    setCancelled((count) => count + 1);
    setNested(undefined);
  };
  const save = () => {
    setSaved((count) => count + 1);
    setShown(undefined);
  };
  const remove = () => {
    setDeleted((count) => count + 1);
    setNested(undefined);
    if (shown() === "Long question") setShown(undefined);
  };
  const CancelAndSave = () => (
    <>
      <Button variant="ghost" onClick={cancel}>
        Cancel
      </Button>
      <Button onClick={save}>Save</Button>
    </>
  );
  const Opener = (props: { children: string }): JSX.Element => (
    <Button variant="outline" onClick={() => setShown(props.children)}>
      {props.children}
    </Button>
  );

  return (
    <AppShell locale="en" title="Dialogs" brand="Dialogs">
      <div class="flex flex-col items-start gap-4 p-4">
        <p>
          {cancelled()} cancelled, {saved()} saved, {deleted()} deleted
        </p>
        <p>Quick settings are {settings() ? "open" : "closed"}</p>
        <Opener>Edit item</Opener>
        <Opener>Terms</Opener>
        <Opener>Long dialog</Opener>
        <Opener>Rename</Opener>
        <Opener>Long question</Opener>
        <PopupPopover
          title="Lines"
          trigger={(trigger) => (
            <Button variant="outline" {...trigger}>
              Read
            </Button>
          )}
        >
          <Lines />
        </PopupPopover>
        <PopupPopover
          title="Find"
          trigger={(trigger) => (
            <Button variant="outline" {...trigger}>
              Find
            </Button>
          )}
        >
          <Button variant="outline">All places</Button>
          <Search />
        </PopupPopover>
        <PopupPopover
          title="Quick settings"
          titleHidden
          align="start"
          side="right"
          open={settings()}
          onOpenChange={(open) => setSettings(open || locked())}
          trigger={(trigger) => (
            <Button variant="outline" {...trigger}>
              Quick settings
            </Button>
          )}
        >
          <Field id="nickname" label="Nickname" />
          <Button
            variant="outline"
            onClick={() => setLocked((before) => !before)}
          >
            {locked() ? "Unlock" : "Lock"}
          </Button>
          <Button variant="outline" onClick={() => setResets(true)}>
            Reset
          </Button>
          <PopupQuestion
            open={resets()}
            title="Reset everything?"
            action="Reset all"
            onAction={() => setResets(false)}
            cancel="Keep all"
            onCancel={() => setResets(false)}
          />
        </PopupPopover>
      </div>

      <PopupDialog
        open={shown() === "Edit item"}
        title="Edit item"
        description="What it is called and how big it is."
        onCancel={cancel}
        footer={<CancelAndSave />}
      >
        <Field id="name" label="Name" value="Lamp" />
        <PopupSelect
          title="Size"
          value={size()}
          onValueChange={setSize}
          options={SIZES}
        />
        <PopupMenu
          title="More"
          trigger={(trigger) => (
            <Button variant="outline" {...trigger}>
              More
            </Button>
          )}
        >
          <PopupItem onSelect={() => setSaved((count) => count + 1)}>
            Save a copy
          </PopupItem>
        </PopupMenu>
        <PopupPopover
          title="Colour"
          trigger={(trigger) => (
            <Button variant="outline" {...trigger}>
              Colour
            </Button>
          )}
        >
          Red as a brick
        </PopupPopover>
        <Button variant="outline" onClick={() => setNested("Explanation")}>
          Explain
        </Button>
        <Button variant="outline" onClick={() => setNested("Delete")}>
          Delete item
        </Button>
        <PopupDialog
          open={nested() === "Explanation"}
          title="Explanation"
          onCancel={cancelNested}
        >
          <p>An item is a thing.</p>
        </PopupDialog>
        <PopupQuestion
          open={nested() === "Delete"}
          title="Delete the item?"
          description="It cannot be brought back."
          destructive
          action="Delete"
          onAction={remove}
          cancel="Keep"
          onCancel={cancelNested}
        />
      </PopupDialog>
      <PopupDialog
        open={shown() === "Terms"}
        title="Terms"
        footer={<Button onClick={() => setShown(undefined)}>Agree</Button>}
      >
        <p>There is no way around them.</p>
      </PopupDialog>
      <PopupDialog
        open={shown() === "Long dialog"}
        title="A long title that has to make room for the close button in its corner"
        onCancel={cancel}
        footer={<CancelAndSave />}
      >
        <Lines />
        <Field id="comment" label="Comment" />
      </PopupDialog>
      <PopupDialog
        open={shown() === "Rename"}
        title="Rename"
        onCancel={cancel}
        initialFocus={() => secondName}
        footer={<CancelAndSave />}
      >
        <Field id="first-name" label="First name" />
        <Field
          id="second-name"
          label="Second name"
          ref={(field) => (secondName = field)}
        />
      </PopupDialog>
      <PopupQuestion
        open={shown() === "Long question"}
        title="Delete all of it?"
        destructive
        action="Delete"
        onAction={remove}
        cancel="Keep"
        onCancel={cancel}
      >
        <Lines />
      </PopupQuestion>
    </AppShell>
  );
}
