import { createEventListener } from "@solid-primitives/event-listener";
import { type JSX, Portal } from "@solidjs/web";
import { createEffect, createMemo, createSignal, Loading, Show } from "solid-js";
import type { Covering } from "~/lib/ohmtools/covers";
import { goesBack } from "~/lib/ohmtools/escape";
import { focusIsLost, focusQuietly, pressedButtons, takesFocus } from "~/lib/ohmtools/last-used";
import { createLevel } from "~/lib/ohmtools/level";
import type { Opening } from "~/lib/ohmtools/opening";
import { cn } from "~/lib/utils";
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
  /** Given while a view one level deeper is shown: on a page back and Esc run this instead */
  onSubBack?: ((shownByBrowser: boolean) => void) | undefined;
  /** What takes the focus, asked when it does. Default: a page itself, else the first control */
  firstFocus?: (() => HTMLElement | undefined) | undefined;
  /** Where in the shell it stands. Panels say `aside`. */
  host?: "aside" | "covers";
  /** With its borders, in CSS */
  width?: string | undefined;
  /**
   * No size by `wide:` or `compact:`: as a device turns they apply before `as` changes, and what scrolls
   * in it loses its position.
   */
  class?: string | undefined;
  children: JSX.Element;
};

/**
 * A region that covers the shell while `covers` is true and is an ordinary part of it otherwise: one
 * element throughout. It moves in and out by itself while it covers; nobody starts a view transition for it.
 */
export function Cover(props: CoverProps) {
  const shell = useShell();
  const [gone, setGone] = createSignal<Opening>();
  const shown = createMemo<Opening | undefined>(
    (before) => props.opening ?? (before === gone() ? undefined : before),
  );
  const covering = createMemo(() => (props.covers ? props.opening : undefined));
  const isPage = () => props.as === "page";
  let shownByBrowser = false;

  const place = shell.createCover(() => {
    const opening = covering();
    return opening && { order: opening.order, as: props.as };
  });

  createLevel(() => {
    const opening = covering();
    return (
      opening && {
        layer: isPage() || place.isUnderPage() ? "page" : "popup",
        opening,
        back: (shown) => {
          shownByBrowser = shown;
          props.onBack(shown);
          return true;
        },
      }
    );
  });
  createLevel(() => {
    const opening = covering();
    return opening && isPage() && props.onSubBack
      ? {
          layer: "sub",
          opening,
          back: (shown) => {
            props.onSubBack?.(shown);
            return true;
          },
        }
      : undefined;
  });

  return (
    <Show when={props.host === "aside" ? shell.aside() : shell.covers()}>
      {(host) => (
        <Portal mount={host()}>
          <Show when={shown()}>
            {(opening) => (
              <Region
                {...props}
                shown={opening()}
                form={props.covers ? props.as : "column"}
                isInPlace={place.isInPlaceOfSheet()}
                leavesAtOnce={() => shownByBrowser}
                onGone={setGone}
              />
            )}
          </Show>
        </Portal>
      )}
    </Show>
  );
}

const CONTROL = "button, a[href], input, select, textarea, [tabindex='0']";

const LOOK = {
  column: "relative",
  page: "absolute inset-0 flex flex-col bg-background pt-(--safe-top) pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] starting:[translate:48px] data-closing:[translate:48px]",
  sheet:
    "absolute inset-y-0 right-0 flex flex-col rounded-l-[10px] border-l border-foreground/30 pt-(--safe-top) pr-[env(safe-area-inset-right)] popup-glass starting:[translate:40px] data-closing:[translate:40px]",
  dialog:
    "absolute inset-0 m-auto h-fit w-fit rounded-[10px] ring-1 ring-foreground/30 popup-glass",
};
const FADES =
  "ease-[cubic-bezier(0.2,0,0,1)] duration-[560ms] data-closing:duration-[400ms] data-still:transition-none starting:opacity-0 data-closing:opacity-0";
const QUICKLY = "duration-200 data-closing:duration-200";

/** What `Cover` shows from its opening until it has moved out */
function Region(
  props: CoverProps & {
    shown: Opening;
    form: keyof typeof LOOK;
    /** It stands where another sheet stood, without movement. */
    isInPlace: boolean;
    leavesAtOnce: () => boolean;
    onGone: (opening: Opening) => void;
  },
) {
  const shell = useShell();
  let element!: HTMLDivElement;
  const covered = createMemo(() => {
    const top = shell.top();
    return top !== undefined && top.order !== props.shown.order;
  });
  const look = () => (props.form === "column" ? undefined : props.form);

  let focusedFor: number | undefined;
  let coveredAs: keyof typeof LOOK | undefined;
  createEffect(
    () => ({
      order: props.opening?.order,
      form: props.form,
      covered: covered(),
      // Another view may have taken the focused control with it.
      view: [props.title, props.onSubBack !== undefined],
    }),
    ({ order, form, covered }, before) => {
      if (covered) coveredAs ??= form;
      if (order === undefined || covered) return;
      const turned = coveredAs !== undefined && coveredAs !== form;
      coveredAs = undefined;
      const isNew = focusedFor !== order;
      focusedFor = order;
      const staysBeside = form === "column" && (isNew || before?.form === "column");
      // Later than what gives the focus back and what focuses itself.
      queueMicrotask(() => {
        const isInside = element.contains(document.activeElement);
        // In its new form the control that is focused again may be out of sight.
        if (turned && isInside) document.activeElement?.scrollIntoView({ block: "nearest" });
        if (staysBeside || !element.isConnected || (!focusIsLost() && (isInside || !isNew))) return;
        const first =
          form === "page" || form === "column"
            ? undefined
            : [...element.querySelectorAll<HTMLElement>(CONTROL)].find(takesFocus);
        focusQuietly(props.firstFocus?.() ?? first ?? element);
      });
    },
  );

  // After a popup's own listener, which is the document's.
  createEventListener(
    () => (props.opening && look() ? window : undefined),
    "keydown",
    (event) => {
      if (!goesBack(event, element)) return;
      event.preventDefault();
      const leave = (props.form === "page" && props.onSubBack) || props.onBack;
      leave(false);
    },
  );

  createEffect(
    () => ({
      left: props.opening ? undefined : props.shown,
      covers: look() !== undefined,
      covered: covered(),
      // Read before the change reaches the document.
      pressed: props.opening ? [] : pressedButtons(),
    }),
    ({ left, covers, covered, pressed }, before) => {
      if (!left) return;
      const isNew = left !== before?.left;
      if (isNew && (element.contains(document.activeElement) || (covers && focusIsLost()))) {
        const wasPressed = (one: HTMLElement) => one.ariaPressed === "false" && takesFocus(one);
        const next = left.opener() ?? pressed.find(wasPressed);
        if (next) focusQuietly(next);
      }
      const moving = covers && !covered && !props.leavesAtOnce() ? element.getAnimations() : [];
      if (moving.length === 0) props.onGone(left);
      else
        void Promise.allSettled(moving.map(({ finished }) => finished)).then(() =>
          props.onGone(left),
        );
    },
  );

  const closing = () => (props.opening ? undefined : "");
  const still = () => (props.isInPlace ? "" : undefined);
  const stacked = () => ({ "z-index": look() && String(props.shown.order) });

  return (
    <>
      <Show when={props.form === "sheet" || props.form === "dialog"}>
        <div
          inert={covered() || !props.opening}
          data-closing={closing()}
          data-still={still()}
          class={cn(
            "absolute inset-0 bg-black/40 transition-opacity dark:bg-black/70",
            FADES,
            props.form === "dialog" && QUICKLY,
          )}
          style={stacked()}
          onClick={() => props.onBack(false)}
        />
      </Show>
      <div
        ref={element}
        role={props.form === "sheet" || props.form === "dialog" ? "dialog" : "region"}
        aria-label={props.title}
        tabindex={-1}
        inert={covered() || !props.opening}
        data-closing={closing()}
        data-still={still()}
        class={cn(
          "outline-none",
          look() && ["transition-[translate,opacity,scale]", FADES],
          props.form === "dialog" && [QUICKLY, "starting:scale-95 data-closing:scale-95"],
          LOOK[props.form],
          props.class,
        )}
        style={{ ...stacked(), width: props.width }}
      >
        <Loading>{props.children}</Loading>
      </div>
    </>
  );
}
