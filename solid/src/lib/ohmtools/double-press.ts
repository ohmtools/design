const TIME = 500;
const DISTANCE = 16;

type Press = { target: EventTarget | null; x: number; y: number; time: number };

let last: Press | undefined;
let closing: Press | undefined;
let ignored = false;

const at = (event: PointerEvent): Press => ({
  target: event.target,
  x: event.clientX,
  y: event.clientY,
  time: performance.now(),
});

const isSecondOf = (first: Press, { x, y, time }: Press) =>
  time - first.time < TIME && Math.hypot(x - first.x, y - first.y) < DISTANCE;

function follow(event: Event) {
  if (event.type === "pointerdown") {
    last = at(event as PointerEvent);
    ignored = closing !== undefined && isSecondOf(closing, last);
    closing = undefined;
  }
  // A key makes a click, too, with a `detail` of 0.
  if (!ignored || (event.type === "click" && (event as MouseEvent).detail === 0)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}

if (typeof window !== "undefined")
  for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"])
    window.addEventListener(type, follow, true);

/**
 * To be called as `popup` closes: the second half of a double press on something in it does not count
 * for what lies under it. What goes away is `inert` and lets presses through.
 */
export function ignoreDoublePress(popup: Element) {
  if (last && popup.contains(last.target as Node)) closing = last;
}
