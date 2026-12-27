import type { ComponentProps, JSX } from "@solidjs/web";
import { type Accessor, createEffect, createSignal, merge } from "solid-js";

/** Gets what makes a control the trigger, to spread on it: `(trigger) => <Button {...trigger}>…</Button>` */
export type PopupTrigger = (trigger: ComponentProps<"button">) => JSX.Element;

/** The state an app may hold itself: with `open` it does, without it the popup holds its own. */
export type OpenState = {
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean, event?: Event) => void) | undefined;
};

/** What a popup's late part gets instead of `OpenState` and `trigger` */
export type LateTrigger = {
  /** Only once the trigger is a real one: UI SDK takes it on without an update, and without the focus, if it is open. */
  isOpen: Accessor<boolean>;
  onOpenChange: (open: boolean, event?: Event) => void;
  /** Hands over what UI SDK makes of the trigger */
  renderTrigger: PopupTrigger;
};

/**
 * The state of a popup and its trigger, which stands from the start and becomes a real one with the popup's
 * code. A press before that counts.
 */
export function createTrigger(
  props: OpenState,
  kind: "menu" | "dialog" | "listbox",
  hasTrigger = true,
) {
  const [own, setOwn] = createSignal(false);
  const isOpen = () => props.open ?? own();
  const onOpenChange = (open: boolean, event?: Event) => {
    setOwn(open);
    props.onOpenChange?.(open, event);
  };
  const early: ComponentProps<"button"> = {
    "aria-haspopup": kind,
    get "aria-expanded"() {
      return isOpen() ? "true" : "false";
    },
    onClick: (event) => onOpenChange(!isOpen(), event),
  };
  const [current, setCurrent] = createSignal(early, { ownedWrite: true });
  const [isReal, setIsReal] = createSignal(!hasTrigger);
  createEffect(
    () => current() !== early,
    // The attributes of this flush come first.
    (isThere) => void (isThere && queueMicrotask(() => setIsReal(true))),
  );
  const late: LateTrigger = {
    isOpen: () => isReal() && isOpen(),
    onOpenChange,
    renderTrigger: (trigger) => {
      setCurrent(() => trigger);
      return undefined;
    },
  };
  const trigger = merge(() => current());
  return { trigger, late };
}
