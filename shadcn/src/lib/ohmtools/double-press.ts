const TIME = 500;
const DISTANCE = 16;

// A popup with all that belongs to it, its scrim too, but no tooltip.
const POPUP =
  "[data-base-ui-portal]:has([role=dialog], [role=alertdialog], [role=menu], [role=listbox])";
const OPEN = `${POPUP}:has(> [data-open])`;
// Or a dialog shown as a page.
const SURFACE = `${POPUP}, [role=dialog]:not([data-base-ui-portal] *)`;

type Press = {
  surface: Element | null;
  popups: readonly Element[];
  x: number;
  y: number;
  // As the app was done with it: a slow one shows only then what the press has opened.
  time: number;
};

const surfaceOf = (target: EventTarget | null) =>
  target instanceof Element ? target.closest(SURFACE) : null;

const closes = (surface: Element | null) =>
  surface !== null && surface.matches(POPUP) && !surface.matches(OPEN);

const pressOf = (event: PointerEvent): Press => ({
  surface: surfaceOf(event.target),
  popups: [...document.querySelectorAll(OPEN)],
  x: event.clientX,
  y: event.clientY,
  time: performance.now(),
});

const isSecondOf = (first: Press, { x, y, time }: Press) =>
  time - first.time < TIME && Math.hypot(x - first.x, y - first.y) < DISTANCE;

const isElsewhere = (first: Press, { surface, popups }: Press) =>
  surface !== first.surface ||
  popups.some((popup) => !first.popups.includes(popup));

const PRESS = [
  "pointerdown",
  "touchstart",
  "mousedown",
  "pointerup",
  "touchend",
  "mouseup",
  "click",
];

// Nothing in a popup on its way out can be pressed, and the second half of a double press does not
// reach what the first has opened or uncovered. Nor does a held key reach what it has opened.
export function watchPresses(): () => void {
  let first: Press | undefined;
  let ignored = false;
  let wentDown: EventTarget | null = null;

  const isIgnored = (event: Event) => {
    if (event instanceof KeyboardEvent) {
      if (event.type === "keydown" && !event.repeat) wentDown = event.target;
      return (
        ["Enter", " "].includes(event.key) &&
        (event.target !== wentDown || closes(surfaceOf(event.target)))
      );
    }
    // Made by a key or by the app.
    if (event.type === "click" && (event as MouseEvent).detail === 0)
      return closes(surfaceOf(event.target));
    if (event.type === "pointerdown") {
      const press = pressOf(event as PointerEvent);
      ignored =
        closes(press.surface) ||
        (first !== undefined &&
          isSecondOf(first, press) &&
          isElsewhere(first, press));
      if (!ignored) first = press;
    } else if (event.type === "click" && !ignored && first) {
      const press = first;
      press.time = Infinity;
      setTimeout(() => (press.time = performance.now()));
    }
    return ignored;
  };
  const follow = (event: Event) => {
    if (!isIgnored(event)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  const stop = new AbortController();
  for (const type of [...PRESS, "keydown", "keypress"])
    window.addEventListener(type, follow, {
      capture: true,
      passive: false,
      signal: stop.signal,
    });
  return () => stop.abort();
}
