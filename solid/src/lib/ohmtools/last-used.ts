const REMEMBERED = 8;
const CONTROL =
  "button, a[href], input, select, textarea, summary, [contenteditable], [tabindex]:not([tabindex='-1'])";
const OPENS_KEYBOARD =
  "select, textarea, input:not([type=button], [type=submit], [type=checkbox], [type=radio], [type=range], [type=color], [type=file])";

let used: readonly HTMLElement[] = [];
let touched = false;

function use({ target }: Event) {
  const control = target instanceof Element && target.closest<HTMLElement>(CONTROL);
  if (control) used = [control, ...used.filter((one) => one !== control)].slice(0, REMEMBERED);
}

if (typeof document !== "undefined") {
  document.addEventListener("focusin", use, true);
  // Safari does not focus a button that is pressed.
  document.addEventListener("click", use, true);
  document.addEventListener(
    "pointerdown",
    (event) => {
      touched = event.pointerType !== "mouse";
      // Menus open on it. A finger may only begin to scroll, and they wait for its click.
      if (event.pointerType !== "touch") use(event);
    },
    true,
  );
  document.addEventListener("keydown", (event) => (touched &&= event.key !== "Tab"), true);
}

/** The controls focused or pressed last, newest first */
export const lastUsed = () => used;

/** Can it be focused now, and without opening a phone's keyboard? */
export const takesFocus = (one: HTMLElement) =>
  one.isConnected &&
  !one.matches(":disabled") &&
  !one.matches(OPENS_KEYBOARD) &&
  !one.isContentEditable &&
  !one.closest("[inert]") &&
  one.checkVisibility({ visibilityProperty: true });

/** Focuses without scrolling and, after a touch, without a ring: after typing browsers would show one. */
export function focusQuietly(element: HTMLElement) {
  element.focus(touched ? { preventScroll: true, focusVisible: false } : { preventScroll: true });
}

/** Has nothing the focus that could keep it? An element that became `inert` still has it for a moment. */
export function focusIsLost() {
  const now = document.activeElement;
  return !now || now === document.body || now.closest("[inert]") !== null;
}

/** The buttons shown as pressed: in a header those of the open panels */
export const pressedButtons = () => [
  ...document.querySelectorAll<HTMLElement>("[aria-pressed='true']"),
];
