import type { JSX } from "@solidjs/web";
import { ChevronLeft } from "@lucide/solid";
import { createEffect, createMemo, Show } from "solid-js";
import { Button } from "~/components/ui/button";
import { focusIsLost, focusQuietly, lastUsed, takesFocus } from "~/lib/ohmtools/last-used";
import { createOpening } from "~/lib/ohmtools/opening";
import { Cover } from "./cover";

/** A page an app builds itself: it covers the whole shell on every step it is open. */
export function Page(props: {
  open: boolean;
  title: string;
  /** What the arrow, Esc and the browser's back do; `onBack` goes first */
  onClose: () => void;
  /** Given while the page shows a view one level deeper, with a title of its own: leaves that view */
  onBack?: (() => void) | undefined;
  subtitle?: string | undefined;
  /** Icon buttons at the right of the header */
  actions?: JSX.Element;
  /** Default "Back" */
  backLabel?: string;
  children: JSX.Element;
}) {
  const opening = createOpening(() => props.open);
  return (
    <Cover
      opening={opening()}
      covers
      as="page"
      title={props.title}
      onBack={() => props.onClose()}
      onSubBack={props.onBack && (() => props.onBack?.())}
    >
      <PageHeader
        title={props.title}
        subtitle={props.subtitle}
        backLabel={props.backLabel}
        onBack={() => (props.onBack ?? props.onClose)()}
        actions={props.actions}
      />
      <PageContent inSubView={props.onBack !== undefined}>{props.children}</PageContent>
    </Cover>
  );
}

/** The header of a page and of a panel */
export function PageHeader(props: {
  title: string;
  subtitle?: string | undefined;
  /** No arrow without it */
  onBack?: (() => void) | undefined;
  /** Default "Back" */
  backLabel?: string | undefined;
  /** Icon buttons at the right */
  actions?: JSX.Element;
}) {
  return (
    <header class="flex h-14 shrink-0 items-center gap-2 px-4 compact:px-6">
      <Show when={props.onBack}>
        <Button
          variant="ghost"
          size="icon"
          aria-label={props.backLabel ?? "Back"}
          class="-ml-2"
          onClick={() => props.onBack?.()}
        >
          <ChevronLeft class="size-5" />
        </Button>
      </Show>
      <div class="min-w-0 flex-1">
        <h2 class="truncate text-base leading-6 font-semibold">{props.title}</h2>
        <Show when={props.subtitle}>
          <p class="truncate text-xs text-muted-foreground">{props.subtitle}</p>
        </Show>
      </div>
      <div class="-mr-2 flex items-center gap-2 empty:hidden">{props.actions}</div>
    </header>
  );
}

/**
 * What scrolls in a page and in a panel. A sub view opens at its beginning, the main view is back where
 * it was. If the view took the focused control away the content has the focus, going back the control
 * that led into the sub view.
 */
export function PageContent(props: { inSubView: boolean; children: JSX.Element }) {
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
