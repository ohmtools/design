// ohmtools/design: shadcn/src/lib/ohmtools/page-focus.ts (copied by `ohmtools-design add`, do not edit)
const LENGTH = 8;
const FOCUSABLE = "a[href], button, input, select, textarea, [tabindex]:not([aria-hidden])";
// A focus the app sets here could open a phone's keyboard.
const TYPED_INTO = "input, select, textarea, [contenteditable]";

let trail: HTMLElement[] = [];
let touched = false;

const LISTENERS: Record<string, (event: Event) => void> = {
  focusin: remember,
  // Safari does not focus a button that is pressed.
  click: remember,
  pointerdown: (event) => (touched = (event as PointerEvent).pointerType === "touch"),
  // Not every key: a phone's keyboard sends them, too.
  keydown: (event) => {
    if ((event as KeyboardEvent).key === "Tab") touched = false;
  },
};

export function followFocus(): () => void {
  const listeners = Object.entries(LISTENERS);
  for (const [type, listener] of listeners) document.addEventListener(type, listener, true);
  return () => {
    for (const [type, listener] of listeners) document.removeEventListener(type, listener, true);
  };
}

function remember({ target }: Event) {
  const element = target instanceof Element && target.closest<HTMLElement>(FOCUSABLE);
  if (element) trail = [...trail.filter((one) => one !== element), element].slice(-LENGTH);
}

export function focusTrail(): readonly HTMLElement[] {
  return trail;
}

const nothingFocused = () =>
  document.activeElement === null || document.activeElement === document.body;

// With the control used last, which is gone.
export function focusWentAway(): boolean {
  return nothingFocused() && trail.at(-1)?.isConnected === false;
}

export function returnFocus(before: readonly HTMLElement[]) {
  for (const element of [...before].reverse()) {
    if (!nothingFocused()) return;
    if (element.matches(TYPED_INTO)) continue;
    element.focus({ preventScroll: true, ...(touched && { focusVisible: false }) });
  }
}

// Without a turn Base UI knows itself what had the focus.
export function focusAfter({
  turned,
  focusBefore,
}: {
  turned: boolean;
  focusBefore: readonly HTMLElement[];
}): HTMLElement | true {
  const shown = (one: HTMLElement) => one.getClientRects().length > 0 && !one.matches(TYPED_INTO);
  return (turned && [...focusBefore].reverse().find(shown)) || true;
}

// Base UI scrolls to the control it focuses, away from a long popup's beginning.
// `true` leaves the choice to Base UI.
export function focusInSight(popup: HTMLElement | null, openedBy: string): HTMLElement | true {
  if (!popup) return true;
  if (openedBy === "touch") return popup;
  const first = [...popup.querySelectorAll<HTMLElement>(FOCUSABLE)].find(
    (one) => one.tabIndex >= 0 && !one.matches(":disabled") && one.getClientRects().length > 0,
  );
  const below = (one: HTMLElement) =>
    one.getBoundingClientRect().bottom > popup.getBoundingClientRect().bottom;
  return first && below(first) ? popup : true;
}

// Dialogs lie over the other pages, the one opened last on top. Of the others the
// one opened last hides the rest, wherever a turned phone has put them.
export function coverPages(slot: HTMLElement | undefined): HTMLElement | undefined {
  const pages = [...(slot?.children ?? [])] as HTMLElement[];
  const opening = (page: HTMLElement) => Number(page.getAttribute("data-opening"));
  const counted = pages.filter((page) => opening(page) > 0);
  const last = counted.sort((a, b) => opening(a) - opening(b)).at(-1);
  for (const page of counted) page.toggleAttribute("data-covered", page !== last);
  const dialog = pages.filter((page) => page.getAttribute("role") === "dialog").at(-1);
  for (const page of pages)
    page.inert = dialog ? page !== dialog : page !== last && counted.includes(page);
  return dialog ?? last;
}

// Popups keep their Esc from the window or take it with the focus inside them.
export function goesBack(event: KeyboardEvent, page: Element): boolean {
  const target = event.target as Node | null;
  // Safari ends a composition before the keydown, only `keyCode` still tells (WebKit bug 165004).
  const composing = event.isComposing || event.keyCode === 229;
  return (
    event.key === "Escape" &&
    !event.repeat &&
    !event.defaultPrevented &&
    !composing &&
    !page.closest("[inert]") &&
    (page.contains(target) || target === page.ownerDocument.body)
  );
}

type ChangeDetails = { event: Event; cancel: () => void };

export function onePopupPerEsc<Details extends ChangeDetails>(
  onOpenChange: (open: boolean, details: Details) => void,
): (open: boolean, details: Details) => void {
  return (open, details) => {
    const { key, repeat } = details.event as KeyboardEvent;
    if (key === "Escape" && repeat) {
      details.cancel();
      // Android's `CloseWatcher` of a drawer takes every Esc that is left.
      details.event.preventDefault();
    } else onOpenChange(open, details);
  };
}
