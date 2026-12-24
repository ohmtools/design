import type { JSX } from "@solidjs/web";
import { X } from "@lucide/solid";
import { createEffect, createMemo, createSignal, Show } from "solid-js";
import { Button } from "~/components/ui/button";
import { focusIsLost, focusQuietly, lastUsed, takesFocus } from "~/lib/ohmtools/last-used";
import { createOpening } from "~/lib/ohmtools/opening";
import { widthByKey } from "~/lib/ohmtools/panel-rules";
import { createColumn, type PanelColumn, type WidthRange } from "~/lib/ohmtools/panel-width";
import { createStep } from "~/lib/ohmtools/steps";
import { cn } from "~/lib/utils";
import { Cover } from "./cover";
import { PageHeader } from "./page";

/**
 * Something beside the content that stays open: a column on wide screens, a sheet from the right on
 * compact ones, a page on phones.
 */
export function Panel(props: {
  open: boolean;
  /** The person closes it: the close button, on phones the arrow, back and Esc, a press beside a sheet */
  onClose: () => void;
  title: string;
  /** Where this device remembers the width the person gave the column */
  storageKey: string;
  width?: WidthRange | undefined;
  subtitle?: string | undefined;
  /** Icon buttons at the right of the header */
  actions?: JSX.Element;
  /** Given while the panel shows a sub view: leads back to its main view */
  onBack?: (() => void) | undefined;
  /** Its place among two columns, the oldest is 0. `createPanels` says it. */
  order?: number;
  /** Default "Close" */
  closeLabel?: string | undefined;
  /** Default "Back" */
  backLabel?: string | undefined;
  /** What screen readers call the column's edge. Default "Width" */
  widthLabel?: string | undefined;
  children: JSX.Element;
}) {
  const step = createStep();
  const opening = createOpening(() => props.open && props.storageKey);
  const isColumn = createMemo(() => step() === "wide");
  const column = createColumn({
    shown: () => props.open && isColumn(),
    storageKey: () => props.storageKey,
    range: () => props.width,
  });

  return (
    <Cover
      opening={opening()}
      host="aside"
      covers={!isColumn()}
      as={step() === "narrow" ? "page" : "sheet"}
      title={props.title}
      onBack={() => props.onClose()}
      onSubBack={props.onBack && (() => props.onBack?.())}
      width={
        {
          narrow: undefined,
          compact: `min(max(380px, ${column.bounds().initial}px), 100vw - 2rem)`,
          wide: `${column.width()}px`,
        }[step()]
      }
      class={cn(
        "flex flex-col",
        isColumn() && "shrink-0 border-l pr-[env(safe-area-inset-right)]",
        props.order === 0 && "order-first",
      )}
    >
      <Show when={isColumn()}>
        <Edge column={column} label={props.widthLabel} />
      </Show>
      <PageHeader
        title={props.title}
        subtitle={props.subtitle}
        backLabel={props.backLabel}
        onBack={
          step() === "narrow" || props.onBack ? () => (props.onBack ?? props.onClose)() : undefined
        }
        actions={
          <>
            {props.actions}
            <Show when={step() !== "narrow"}>
              <Button
                variant="ghost"
                size="icon"
                aria-label={props.closeLabel ?? "Close"}
                onClick={() => props.onClose()}
              >
                <X />
              </Button>
            </Show>
          </>
        }
      />
      <Content inSubView={props.onBack !== undefined}>{props.children}</Content>
    </Cover>
  );
}

/**
 * What scrolls. A sub view opens at its beginning, the main view is back where it was. If the view took
 * the focused control away the content has the focus, going back the control that led into the sub view.
 */
function Content(props: { inSubView: boolean; children: JSX.Element }) {
  let element: HTMLDivElement | undefined;
  const isSub = createMemo(() => props.inSubView);
  // A memo runs before the document changes: the view that goes is still there to be asked.
  const main = createMemo<{ top: number; ledIn?: HTMLElement | undefined }>((before) =>
    isSub() ? { top: element?.scrollTop ?? 0, ledIn: lastUsed()[0] } : (before ?? { top: 0 }),
  );
  createEffect(
    () => ({ isSub: isSub(), main: main() }),
    ({ isSub, main }) => {
      if (!element) return;
      element.scrollTop = isSub ? 0 : main.top;
      if (!focusIsLost()) return;
      const { ledIn } = main;
      const comesBack = !isSub && ledIn && element.contains(ledIn) && takesFocus(ledIn);
      focusQuietly(comesBack ? ledIn : element);
    },
    { defer: true },
  );
  return (
    <div
      ref={element}
      tabindex={-1}
      class="relative flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))] outline-none compact:px-6"
    >
      {props.children}
    </div>
  );
}

/** The left edge of a column: dragged or moved with the keyboard it makes the column wider */
function Edge(props: { column: PanelColumn; label?: string | undefined }) {
  const [dragging, setDragging] = createSignal(false);
  let start = { x: 0, width: 0 };
  createEffect(dragging, (dragging) => {
    if (!dragging) return undefined;
    const { classList } = document.documentElement;
    classList.add("cursor-col-resize", "select-none");
    return () => classList.remove("cursor-col-resize", "select-none");
  });

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={props.label ?? "Width"}
      aria-valuemin={props.column.bounds().min}
      aria-valuemax={props.column.bounds().max}
      aria-valuenow={props.column.width()}
      tabindex={0}
      class="group/edge absolute inset-y-0 -left-px z-10 w-2 cursor-col-resize touch-none outline-none select-none pointer-coarse:w-4"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        start = { x: event.clientX, width: props.column.width() };
        setDragging(true);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId))
          props.column.resize(start.width + start.x - event.clientX);
      }}
      onLostPointerCapture={() => setDragging(false)}
      onDblClick={() => props.column.reset()}
      onKeyDown={(event) => {
        const { min, max } = props.column.bounds();
        const width = widthByKey(event, { width: props.column.width(), min, max });
        if (width === undefined) return;
        event.preventDefault();
        props.column.resize(width);
      }}
    >
      <div
        class={[
          "h-full w-0.5 bg-ring opacity-0 transition-opacity group-hover/edge:opacity-100 group-focus-visible/edge:opacity-100",
          { "opacity-100": dragging() },
        ]}
      />
    </div>
  );
}
