import type { ComponentProps } from "@solidjs/web";
import { createSignal, Errored, Show } from "solid-js";
import { AppShell } from "~/components/ohmtools/app-shell";
import { PageEditor } from "~/components/ohmtools/page-editor";
import { PopupDialog } from "~/components/ohmtools/popup-dialog";
import { PopupPopover } from "~/components/ohmtools/popup-popover";
import { PopupQuestion } from "~/components/ohmtools/popup-question";
import { Button } from "~/components/ui/button";

const Outlined = (props: ComponentProps<"button">) => (
  <Button variant="outline" {...props} />
);

type Part = "popup" | "content";

function Broken(): string {
  throw new Error("broken");
}

/** An app with one view for all errors, as Solid's documentation shows it */
export default function Failing() {
  const [broken, setBroken] = createSignal<Part>();
  const [reports, setReports] = createSignal(0);
  return (
    <Errored
      fallback={(_error, reset) => (
        <div class="flex flex-col items-start gap-4 p-4">
          <p>Something went wrong</p>
          <Outlined onClick={() => setReports((count) => count + 1)}>
            Reported {reports()}
          </Outlined>
          <Outlined
            onClick={() => {
              setBroken(undefined);
              reset();
            }}
          >
            Try again
          </Outlined>
        </div>
      )}
    >
      <App broken={broken()} onBreak={setBroken} />
    </Errored>
  );
}

function App(props: {
  broken: Part | undefined;
  onBreak: (part: Part) => void;
}) {
  const [open, setOpen] = createSignal<"dialog" | "question">();
  const close = () => setOpen(undefined);
  const Fragile = () => (
    <>
      <Outlined onClick={() => props.onBreak("popup")}>Break</Outlined>
      <Show when={props.broken === "popup"}>
        <Broken />
      </Show>
    </>
  );
  return (
    <AppShell locale="en" title="Failing" brand="Failing">
      <div class="flex flex-col items-start gap-4 p-4">
        <Outlined onClick={() => setOpen("dialog")}>Open the dialog</Outlined>
        <PopupPopover
          title="Week"
          trigger={(trigger) => (
            <Outlined {...trigger}>Open the popover</Outlined>
          )}
        >
          <Fragile />
        </PopupPopover>
        <Outlined onClick={() => setOpen("question")}>
          Open the question
        </Outlined>
        <PageEditor title="Names" summary="Ada" fits={false}>
          <Fragile />
        </PageEditor>
        <Show when={props.broken === "content"}>
          <Broken />
        </Show>
      </div>
      <PopupDialog open={open() === "dialog"} title="Dates" onCancel={close}>
        <Fragile />
      </PopupDialog>
      <PopupQuestion
        open={open() === "question"}
        title="Break the content?"
        action="Break"
        onAction={() => {
          close();
          props.onBreak("content");
        }}
        cancel="Keep"
        onCancel={close}
      />
    </AppShell>
  );
}
