import { type JSX, Portal } from "@solidjs/web";
import { For, Show } from "solid-js";
import { Tabs, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { useShell } from "./shell-context";

export type View = { value: string; label: JSX.Element };

/** The views of an app as tabs: in the header, on phones in the bar at the bottom */
export function Views(props: {
  /** What the tabs switch, for screen readers */
  label: string;
  views: View[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <InShell>
      <Tabs value={props.value} onValueChange={(value) => value && props.onChange(value)}>
        <TabsList aria-label={props.label}>
          <For each={props.views} keyed={(view) => view.value}>
            {(view) => <TabsTrigger value={view().value}>{view().label}</TabsTrigger>}
          </For>
        </TabsList>
      </Tabs>
    </InShell>
  );
}

/** Controls that belong to the view, beside its tabs. Any part of the app may add some. */
export function ViewControls(props: { children: JSX.Element }) {
  return <InShell>{props.children}</InShell>;
}

function InShell(props: { children: JSX.Element }) {
  const { views } = useShell();
  return <Show when={views()}>{(host) => <Portal mount={host()}>{props.children}</Portal>}</Show>;
}
