import type { JSX } from "@solidjs/web";
import { ChevronLeft } from "@lucide/solid";
import { Show } from "solid-js";
import { Button } from "~/components/ui/button";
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
      <div class="relative flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))] compact:px-6">
        {props.children}
      </div>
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
