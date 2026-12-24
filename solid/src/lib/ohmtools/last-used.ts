const REMEMBERED = 8;

let used: HTMLElement[] = [];
let touched = false;

const CONTROL = "button, a[href], input, select, textarea, summary, [tabindex], [contenteditable]";
const FIELD = "input, select, textarea, [contenteditable]";

function use(event: Event) {
  const control = (event.target as Element | null)?.closest?.<HTMLElement>(CONTROL);
  if (control) used = [control, ...used.filter((one) => one !== control)].slice(0, REMEMBERED);
}

if (typeof document !== "undefined") {
  // Safari focuses no button that is pressed: a click counts as well.
  document.addEventListener("focusin", use, true);
  document.addEventListener("click", use, true);
  document.addEventListener(
    "pointerdown",
    (event) => (touched = event.pointerType !== "mouse"),
    true,
  );
  document.addEventListener("keydown", (event) => event.key === "Tab" && (touched = false), true);
}

/** What was focused or pressed last, newest first */
export const lastUsed = (): readonly HTMLElement[] => used;

/** Is it in the document, in sight, usable, and no field that would open a phone's keyboard? */
export const takesFocus = (one: HTMLElement) =>
  one.isConnected &&
  !one.matches(FIELD) &&
  !one.matches(":disabled") &&
  !one.closest("[inert]") &&
  one.checkVisibility({ visibilityProperty: true });

/** Focuses without scrolling, and without a ring after a touch */
export function focusQuietly(element: HTMLElement) {
  element.focus(touched ? { preventScroll: true, focusVisible: false } : { preventScroll: true });
}

/** Gives the focus back as something closes, unless the app has put it elsewhere */
export function giveFocusBack(opener: HTMLElement | undefined, closing?: Element) {
  const now = document.activeElement;
  if (now && now !== document.body && !closing?.contains(now)) return;
  if (opener) focusQuietly(opener);
}
