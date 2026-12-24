import { type JSX, Portal } from "@solidjs/web";
import { createEffect, createMemo, createSignal, Show } from "solid-js";
import type { Covering } from "@/lib/ohmtools/covers";
import { goesBack } from "@/lib/ohmtools/escape";
import { focusQuietly, giveFocusBack } from "@/lib/ohmtools/last-used";
import { createLevel } from "@/lib/ohmtools/level";
import type { Opening } from "@/lib/ohmtools/opening";
import { cn } from "@/lib/utils";
import { useShell } from "./shell-context";

export type CoverProps = {
  /** From `createOpening`: shown as long as there is one, and while it moves out */
  opening: Opening | undefined;
  /** `false`: an ordinary part of the shell beside the content, a sidebar. It may change while open. */
  covers: boolean;
  /** What it is while it covers: role, look, movement and how it is left. It may change while open. */
  as: Covering["as"];
  /** The accessible name. The heading is the content's. */
  title: string;
  /** Leaves the cover: the browser's back, Esc, a press beside a sheet or a dialog */
  onBack: (shownByBrowser: boolean) => void;
  /** Given while a view one level deeper is shown: back and, on a page, Esc run this instead */
  onSubBack?: ((shownByBrowser: boolean) => void) | undefined;
  /** What has the focus first. Default: a page itself, else the first control */
  firstFocus?: (() => HTMLElement | undefined) | undefined;
  /** Where in the shell it stands. Panels say `aside`. */
  host?: "aside" | "covers";
  class?: string | undefined;
  children: JSX.Element;
};

const FIRST = "button:not(:disabled), a[href], input, select, textarea, [tabindex='0']";

/**
 * A region that covers the shell while `covers` is true and is an ordinary part of it otherwise: one
 * element throughout. It moves in and out by itself while it covers; nobody starts a view transition for it.
 */
export function Cover(props: CoverProps) {
  const shell = useShell();
  const [element, setElement] = createSignal<HTMLElement>();
  const [gone, setGone] = createSignal<Opening>();
  const shown = createMemo<Opening | undefined>(
    (before) => props.opening ?? (before === gone() ? undefined : before),
  );
  const covering = createMemo(() => props.opening !== undefined && props.covers);
  const form = createMemo(() => (props.covers ? props.as : "column"));
  const covered = createMemo(() => {
    const top = shell.top();
    return !props.opening || (top !== undefined && top.order !== props.opening.order);
  });
  const host = () => (props.host === "aside" ? shell.aside() : shell.covers());

  createEffect(
    () => (covering() ? { order: props.opening!.order, as: props.as } : undefined),
    (one) => (one ? shell.cover(one) : undefined),
  );

  createLevel(() =>
    covering() && form() === "page"
      ? {
          layer: "page",
          opening: props.opening!,
          back: (shown) => (props.onBack(shown), true),
        }
      : undefined,
  );
  createLevel(() =>
    covering() && form() === "page" && props.onSubBack
      ? {
          layer: "sub",
          opening: props.opening!,
          back: (shown) => (props.onSubBack?.(shown), true),
        }
      : undefined,
  );

  createEffect(
    () => ({ element: element(), covering: covering() }),
    ({ element, covering }) => {
      if (!element || !covering) return undefined;
      const onKeyDown = (event: KeyboardEvent) => {
        if (!goesBack(event, element)) return;
        event.preventDefault();
        if (props.as === "page" && props.onSubBack) props.onSubBack(false);
        else props.onBack(false);
      };
      document.addEventListener("keydown", onKeyDown);
      return () => document.removeEventListener("keydown", onKeyDown);
    },
  );

  createEffect(
    () => ({ element: element(), covering: covering() }),
    ({ element, covering }) => {
      if (!element || !covering || element.contains(document.activeElement)) return;
      const first =
        props.firstFocus?.() ??
        (props.as === "page" ? undefined : element.querySelector<HTMLElement>(FIRST));
      focusQuietly(first ?? element);
    },
  );

  createEffect(
    () => ({ element: element(), shown: shown(), closed: !props.opening }),
    ({ element, shown, closed }) => {
      if (!element || !shown || !closed) return;
      giveFocusBack(shown.opener(), element);
      void Promise.allSettled(element.getAnimations().map((one) => one.finished)).then(() =>
        setGone(shown),
      );
    },
  );

  return (
    <Show when={shown() && host()}>
      <Portal mount={host()!}>
        <Show when={covering() && form() !== "page"}>
          <div
            class="absolute inset-0 bg-black/40 dark:bg-black/70"
            style={{ "z-index": shown()?.order }}
            onClick={() => props.onBack(false)}
          />
        </Show>
        <div
          ref={setElement}
          role={form() === "page" || form() === "column" ? "region" : "dialog"}
          aria-label={props.title}
          tabindex={-1}
          inert={covered()}
          data-form={form()}
          data-closing={props.opening ? undefined : ""}
          class={cn(
            "outline-none",
            props.covers && "absolute",
            form() === "page" && "inset-0 flex flex-col bg-background",
            form() === "sheet" && "inset-y-0 right-0 popup-glass",
            form() === "dialog" && "inset-0 m-auto popup-glass",
            props.class,
          )}
          style={{ "z-index": props.covers ? shown()?.order : undefined }}
        >
          {props.children}
        </div>
      </Portal>
    </Show>
  );
}
