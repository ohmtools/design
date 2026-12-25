import { createSignal } from "solid-js";
import { AppShell } from "~/components/ohmtools/app-shell";
import { PageEditor } from "~/components/ohmtools/page-editor";
import { Button } from "~/components/ui/button";
import { Field, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";

export default function PanelsEditor() {
  const [count, setCount] = createSignal(0);
  return (
    <AppShell locale="en" title="Editor" brand="Editor">
      <div class="flex flex-col gap-4 p-4">
        <PageEditor title="Functions" summary="f(t) = 1">
          <Field>
            <FieldLabel>Formula</FieldLabel>
            <Input />
          </Field>
        </PageEditor>
        <PageEditor title="Names" summary="Ada" fits>
          <Field>
            <FieldLabel>Name</FieldLabel>
            <Input />
          </Field>
        </PageEditor>
        <Button
          variant="outline"
          class="self-start"
          onClick={() => setCount((count) => count + 1)}
        >
          Add one
        </Button>
        <p>Count: {count()}</p>
      </div>
    </AppShell>
  );
}
