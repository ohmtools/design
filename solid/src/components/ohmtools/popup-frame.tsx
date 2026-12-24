import type { JSX } from "@solidjs/web";
import { onSettled, Show } from "solid-js";
import { cn } from "~/lib/utils";
import type { PopupState } from "./popup-root";

/**
 * The inside of every popup: a drawer's handle and the one part that scrolls, which carries the app's
 * classes. `list`: its entries have the focus, not it.
 */
export function PopupFrame(props: {
  popup: PopupState;
  list?: boolean;
  class?: string | undefined;
  children: JSX.Element;
}) {
  let scroller!: HTMLDivElement;
  onSettled(() => props.popup.attach(scroller.parentElement!));
  return (
    <>
      <Show when={!props.popup.page()}>
        <div aria-hidden="true" class="flex h-3 shrink-0 items-end justify-center compact:hidden">
          <Show when={props.popup.leavable()}>
            <div class="h-1.5 w-25 rounded-full bg-muted" />
          </Show>
        </div>
      </Show>
      <div
        ref={scroller}
        data-popup-scroller=""
        tabindex={props.list ? undefined : -1}
        class={cn("narrow:p-4 narrow:pb-[max(1rem,env(safe-area-inset-bottom))]", props.class)}
      >
        {props.children}
      </div>
    </>
  );
}

/** The heading of a menu's or a list's drawer, whose element has its name already */
export const DrawerTitle = (props: { hidden?: boolean | undefined; children: string }) => (
  <Show when={!props.hidden}>
    <div aria-hidden="true" class="text-base font-semibold wrap-anywhere compact:hidden">
      {props.children}
    </div>
  </Show>
);

/** The scrolling part of a menu or a list */
export const LIST = "flex flex-col gap-2 compact:gap-0 compact:p-1";
