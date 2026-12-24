import { createResizeObserver } from "@solid-primitives/resize-observer";
import { type JSX, Portal } from "@solidjs/web";
import { createEffect, createSignal, For, Show, useContext } from "solid-js";
import { Tabs, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { slideIn } from "~/lib/ohmtools/motion";
import { ShellContext } from "./shell-context";

export type View = {
  value: string;
  /** A text, or an element that says itself which part of it may be cut (`truncate`) */
  label: JSX.Element;
};

const showPicked = (list: HTMLElement | undefined) =>
  list
    ?.querySelector("[aria-selected=true]")
    ?.scrollIntoView({ block: "nearest", inline: "nearest" });

/**
 * The views of an app as tabs: in the header, on phones in the bar at the bottom. As another one is
 * picked the content comes in from the side its tab lies on.
 */
export function Views(props: {
  /** What the tabs switch, for screen readers */
  label: string;
  views: View[];
  value: string;
  onValueChange: (value: string) => void;
}) {
  const { main, views } = useContext(ShellContext);
  const [list, setList] = createSignal<HTMLElement>();

  createResizeObserver(
    () => [list(), views()?.parentElement],
    () => showPicked(list()),
  );
  createEffect(
    () => ({
      picked: props.value,
      order: props.views.map(({ value }) => value),
      list: list(),
      main: main(),
    }),
    ({ picked, order, list, main }, before) => {
      if (!before || before.picked === picked) return;
      showPicked(list);
      const goesRight = order.indexOf(picked) > order.indexOf(before.picked);
      if (main) slideIn(main, goesRight ? 1 : -1, { distance: 48 });
    },
  );

  return (
    <InShell>
      <Tabs value={props.value} onValueChange={props.onValueChange}>
        <TabsList
          ref={setList}
          aria-label={props.label}
          class="narrow:grid narrow:h-10 narrow:w-full narrow:auto-cols-[minmax(0,auto)] narrow:grid-flow-col narrow:justify-stretch"
        >
          <For each={props.views} keyed={(view) => view.value}>
            {(view) => (
              <TabsTrigger value={view().value} class="scroll-mx-4 narrow:min-w-0">
                <Show when={typeof view().label === "string"} fallback={view().label}>
                  <span class="truncate">{view().label}</span>
                </Show>
              </TabsTrigger>
            )}
          </For>
        </TabsList>
      </Tabs>
    </InShell>
  );
}

/**
 * Controls that belong to the view, beside its tabs, on phones below them. Any part of the app may add
 * some; `compact:hidden` keeps one to phones, `order` puts one before the tabs.
 */
export function ViewControls(props: { children: JSX.Element }) {
  return <InShell>{props.children}</InShell>;
}

function InShell(props: { children: JSX.Element }) {
  const { views } = useContext(ShellContext);
  return <Show when={views()}>{(host) => <Portal mount={host()}>{props.children}</Portal>}</Show>;
}
