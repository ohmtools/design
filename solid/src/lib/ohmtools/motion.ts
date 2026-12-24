/** The one easing of everything that moves, as CSS says it */
export const EASE = "cubic-bezier(0.2, 0, 0, 1)";
/** How long what comes in moves, in ms */
export const DURATION_IN = 560;
/** How long what goes out moves, in ms */
export const DURATION_OUT = 400;

export const wantsLessMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * What moves by a view transition: the sidebars of a wide window; `ohmtools.css` says how. What covers
 * the shell moves by itself (`cover.tsx`), a view with `slideIn`.
 */
export type Movement = "panel";

const POPUP = "[role=dialog], [role=alertdialog], [role=menu], [role=listbox]";

let running: ViewTransition | undefined;

/**
 * Makes a change that the browser moves from the old to the new picture. The change is made a moment
 * later, or at once if nothing can or shall move (`undefined`).
 * @param applyNow brings the change into the document, in Solid `flush`
 */
export function move(movement: Movement | undefined, change: () => void, applyNow: () => void) {
  const now = () => {
    change();
    applyNow();
  };
  if (!movement || document.hidden || wantsLessMotion() || !document.startViewTransition) {
    now();
    return;
  }
  const { dataset } = document.documentElement;
  const transition = document.startViewTransition(now);
  running = transition;
  dataset.transition = movement;
  // The pictures lie over everything, a popup in the top layer too.
  const onPopup = (event: Event) => {
    if ((event as ToggleEvent).newState === "open" && (event.target as Element).matches(POPUP))
      transition.skipTransition();
  };
  document.addEventListener("beforetoggle", onPopup, true);
  transition.ready.catch(() => {});
  const end = () => {
    document.removeEventListener("beforetoggle", onPopup, true);
    if (running === transition) delete dataset.transition;
  };
  transition.finished.then(end, end);
}

type SlideOptions = { distance?: number; delay?: number; duration?: number };

/** An element comes in from the right (1), from the left (-1) or only fades in (0). */
export function slideIn(
  element: Element,
  direction: -1 | 0 | 1,
  { distance = 24, delay = 0, duration = DURATION_IN }: SlideOptions = {},
) {
  if (wantsLessMotion()) return;
  element.animate([{ opacity: 0, transform: `translateX(${direction * distance}px)` }, {}], {
    duration,
    delay,
    easing: EASE,
    fill: "backwards",
  });
}

/** CSS's `cubic-bezier()` as a function from time to progress, both from 0 to 1 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (t: number, a: number, b: number) =>
    3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let low = 0;
    let high = 1;
    for (let i = 0; i < 40; i++) {
      const middle = (low + high) / 2;
      if (at(middle, x1, x2) < x) low = middle;
      else high = middle;
    }
    return at(low, y1, y2);
  };
}

/** `EASE` as a function */
export const ease = cubicBezier(0.2, 0, 0, 1);

/** Slow at both ends, for animations that explain something */
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2);
