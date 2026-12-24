import type { JSX } from "@solidjs/web";
import { Pencil, X } from "@lucide/solid";
import { dialog } from "@ui-sdk/core/dialog";
import { usePrimitive } from "@ui-sdk/solid/primitive";
import { createEffect, createMemo, createSignal, onSettled, Show, untrack } from "solid-js";
import { Button } from "~/components/ui/button";
import { focusIsLost, focusQuietly, takesFocus } from "~/lib/ohmtools/last-used";
import { createStep } from "~/lib/ohmtools/steps";
import { swipeAway } from "~/lib/ohmtools/swipe";
import { cn } from "~/lib/utils";
import { createPopup } from "./popup-root";

/**
 * Something to edit in a page. Where it does not fit, a summary stands in its place with a button that
 * shows it as a drawer or, from compact on, as a sheet from the right. It takes effect at once.
 */
export function PageEditor(props: {
  /** The name of the drawer and the sheet */
  title: string;
  summary: JSX.Element;
  editLabel: string;
  /** Default: only on wide screens */
  fits?: boolean;
  /** Default "Close" */
  closeLabel?: string;
  children: JSX.Element;
}) {
  const step = createStep();
  const fits = createMemo(() => props.fits ?? step() === "wide");
  let surface!: HTMLDivElement;
  let closeButton: HTMLButtonElement | undefined;
  // What is closed by the content coming to fit is not opened by its not fitting any more.
  const sheet = createMemo(() =>
    fits() ? undefined : untrack(() => createSheet(() => closeButton)),
  );

  createEffect(
    () => ({ fits: fits(), hadFocus: surface?.contains(document.activeElement) }),
    ({ fits, hadFocus }) => {
      if (!fits) return;
      // UI SDK writes both past its attributes.
      surface.removeAttribute("popover");
      surface.removeAttribute("hidden");
      if (!hadFocus) return;
      if (focusIsLost())
        focusQuietly([...surface.querySelectorAll<HTMLElement>(CONTROL)].find(takesFocus)!);
      document.activeElement?.scrollIntoView({ block: "nearest" });
    },
  );
  onSettled(() =>
    swipeAway(surface, {
      may: () => sheet()?.isDrawer() ?? false,
      leave: () => sheet()?.leave() ?? false,
    }),
  );

  return (
    <>
      <Show when={sheet()}>
        {(sheet) => (
          <div class="flex items-center justify-between gap-3">
            <div class="min-w-0">{props.summary}</div>
            <Button variant="outline" class="narrow:h-10" onClick={() => sheet().open()}>
              <Pencil />
              {props.editLabel}
            </Button>
          </div>
        )}
      </Show>
      <div ref={surface} {...sheet()?.content} class={fits() ? "contents" : SHEET}>
        <Show when={sheet()}>
          {(sheet) => (
            <>
              <div class="flex h-3 shrink-0 items-end justify-center compact:hidden">
                <div class="h-1.5 w-25 rounded-full bg-muted" />
              </div>
              <header class="flex shrink-0 items-center gap-2 px-4 pt-4 compact:h-14 compact:px-6 compact:pt-0">
                <h2 {...sheet().title} class="min-w-0 flex-1 truncate text-base font-semibold">
                  {props.title}
                </h2>
                <Button
                  ref={closeButton}
                  variant="ghost"
                  size="icon"
                  aria-label={props.closeLabel ?? "Close"}
                  class="-mr-2 narrow:hidden"
                  onClick={(event) => sheet().leave(event)}
                >
                  <X />
                </Button>
              </header>
            </>
          )}
        </Show>
        <div
          data-popup-scroller={fits() ? undefined : ""}
          tabindex={fits() ? undefined : -1}
          class={
            fits()
              ? "contents"
              : "flex flex-1 flex-col gap-4 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] compact:px-6 compact:pt-0 compact:pb-[max(1.5rem,env(safe-area-inset-bottom))]"
          }
        >
          {props.children}
        </div>
      </div>
    </>
  );
}

const CONTROL = "button, a[href], input, select, textarea, [tabindex='0']";

const SHEET = cn(
  "compact:right-0 compact:left-auto compact:m-0 compact:h-full compact:max-h-none compact:w-95 compact:max-w-[calc(100vw-2rem)]",
  "compact:rounded-r-none compact:pt-[env(safe-area-inset-top)] compact:pr-[env(safe-area-inset-right)]",
);

/** The drawer or the sheet for as long as the content does not fit: attributes for elements that stay */
function createSheet(closeButton: () => HTMLElement | undefined) {
  const [isOpen, setOpen] = createSignal(false);
  const popup = createPopup({ place: "centred", open: isOpen, onOpenChange: setOpen });
  const { finalFocus, ...attributes } = popup.content;
  const root = usePrimitive(dialog, () => ({
    open: isOpen(),
    onOpenChange: popup.root.onOpenChange,
  }));
  return {
    open: () => setOpen(true),
    leave: popup.leave,
    isDrawer: () => isOpen() && popup.narrow(),
    content: root.slot(
      "content",
      () => ({
        keepMounted: true,
        initialFocus: () => popup.firstFocus({ preferred: closeButton }),
        finalFocus,
      }),
      attributes,
    ),
    title: root.slot("title"),
  };
}
