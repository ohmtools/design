import { bindViewport } from "@ui-sdk/core";
import { type Accessor, createEffect, createMemo, createSignal, flush } from "solid-js";
import { ignoreDoublePress } from "~/lib/ohmtools/double-press";
import { focusQuietly } from "~/lib/ohmtools/last-used";
import { createLevel } from "~/lib/ohmtools/level";
import { createOpening, type Opening } from "~/lib/ohmtools/opening";
import { createStep } from "~/lib/ohmtools/steps";
import { swipeAway } from "~/lib/ohmtools/swipe";
import { type FirstFocus, firstFocus } from "./popup-focus";

export type PopupOptions = {
  /** Where it is from compact on: at its trigger, in the middle of the window or at its right edge */
  place: "anchored" | "centred" | "side";
  open: Accessor<boolean>;
  /** A wish: the popup stays as it is if `open` does not follow at once. */
  onOpenChange: (open: boolean, event?: Event) => void;
  /** `false`: only its own buttons leave it. */
  leavable?: Accessor<boolean>;
  /** On phones a page of its own instead of a drawer */
  page?: Accessor<boolean>;
  /** What it hangs on, scrolled into sight when a phone is turned */
  anchor?: Accessor<Element | undefined>;
};

/** The state an app may hold itself: with `open` it does, without it the popup holds its own. */
export type OpenState = {
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean, event?: Event) => void) | undefined;
};

export function createOpenState(props: OpenState): Pick<PopupOptions, "open" | "onOpenChange"> {
  const [own, setOwn] = createSignal(false);
  return {
    open: () => props.open ?? own(),
    onOpenChange: (open, event) => {
      setOwn(open);
      props.onOpenChange?.(open, event);
    },
  };
}

/** What UI SDK says about a change */
type Change = { reason: string; event?: Event | undefined; cancel: () => void };

/** The press that has left a popup. It leaves no second one, neither one beside both nor a held Esc. */
let spent: Event | undefined;
const isSpent = (event: Event | undefined) =>
  event !== undefined && (event === spent || (event instanceof KeyboardEvent && event.repeat));

/**
 * What every popup does, whatever UI SDK's part it is made of: spread `root` on that part's root and
 * `content` on its content, and put a `PopupFrame` in it.
 */
export function createPopup(options: PopupOptions) {
  const step = createStep();
  const narrow = createMemo(() => step() === "narrow");
  const leavable = () => options.leavable?.() ?? true;
  const page = () => options.page?.() ?? false;
  const opening = createOpening(options.open);
  const lastOpening = createMemo<Opening | undefined>((before) => opening() ?? before);

  /** Asks to close; `true` if it is closed then */
  const leave = (event?: Event) => {
    if (options.open() && leavable() && !isSpent(event)) {
      options.onOpenChange(false, event);
      flush();
      if (!options.open()) spent = event;
    }
    return !options.open();
  };

  const onOpenChange = (open: boolean, { reason, event, cancel }: Change) => {
    if (reason === "focus-out") {
      // An effect may have moved the focus, and there is no `flush` in one: `open` follows later.
      cancel();
      if (leavable()) options.onOpenChange(false, event);
      return;
    }
    if (open) {
      options.onOpenChange(true, event);
      flush();
    } else leave(event);
    if (options.open() !== open) cancel();
  };

  let surface: HTMLElement | undefined;
  createLevel(() => {
    const now = opening();
    return (
      now && {
        layer: page() && narrow() ? "dialog" : "popup",
        opening: now,
        back: (shownByBrowser) => {
          if (surface && shownByBrowser) surface.dataset.still = "";
          const left = leave();
          if (!left) delete surface?.dataset.still;
          return left;
        },
      }
    );
  });

  createEffect(opening, (now) => {
    if (!now) return undefined;
    // Its shots would lie over the popup.
    document.activeViewTransition?.skipTransition();
    return () => surface && ignoreDoublePress(surface);
  });

  createEffect(
    () => ({ narrow: narrow(), anchor: options.open() ? options.anchor?.() : undefined }),
    ({ narrow, anchor }, before) => {
      if (before?.narrow && !narrow) anchor?.scrollIntoView({ block: "nearest" });
    },
  );

  return {
    narrow,
    page,
    leavable,
    leave,
    firstFocus: (options: Omit<FirstFocus, "narrow"> = {}) =>
      surface && firstFocus(surface, { ...options, narrow: narrow() }),
    root: {
      // In its place a covered part of the shell would make it `inert`.
      container: document.body,
      get open() {
        return options.open();
      },
      onOpenChange,
      get dismissible() {
        return leavable();
      },
    },
    content: {
      ref: (element: HTMLElement) => {
        surface = element;
      },
      "data-popup": options.place,
      get "data-page"() {
        return page() ? "" : undefined;
      },
      finalFocus: () => {
        const opener = lastOpening()?.opener();
        if (opener) focusQuietly(opener);
        return opener;
      },
    },
    /** For the time the content is there */
    attach(element: HTMLElement) {
      // Under a popup over another one it is dark already.
      const open = document.querySelectorAll<HTMLElement>("[data-popup][data-open]");
      const under = [...open].filter((one) => one !== element && !("endingStyle" in one.dataset));
      if (under.length > 0)
        element.dataset.over = under.every((one) => one.dataset.popup === "anchored")
          ? "anchored"
          : "dark";
      swipeAway(element, { may: () => narrow() && !page() && leavable(), leave });
      // A dialog's part does this itself.
      return options.place === "anchored" ? bindViewport(element) : undefined;
    },
  };
}

export type PopupState = ReturnType<typeof createPopup>;
