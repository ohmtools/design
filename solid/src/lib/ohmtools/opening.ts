import { type Accessor, createMemo } from "solid-js";
import { lastUsed, takesFocus } from "./last-used";
import { nextOpening } from "./page-history";

/** One time something is open, from the press to its closing, through every turn of the device */
export type Opening = {
  /** What was opened later lies over what was opened before. */
  readonly order: number;
  /** What gets the focus as this closes: what opened it or, if that is gone, what was used before */
  readonly opener: () => HTMLElement | undefined;
};

/**
 * Draws an opening each time `open` turns true. Who shows it gives the focus back: `Cover` does,
 * a popup says `finalFocus={() => opening.opener()}`.
 *
 * What shows several things in turn returns the name of the one shown instead of `true`: a switch is
 * no closing, but from then on what switched gets the focus.
 */
export function createOpening(
  open: Accessor<boolean | string | undefined>,
): Accessor<Opening | undefined> {
  const shown = createMemo(() => open());
  return createMemo<Opening | undefined>((before) => {
    if (!shown()) return undefined;
    const used = lastUsed();
    if (!before) return { order: nextOpening(), opener: () => used.find(takesFocus) };
    const switched = used.slice(0, 1);
    return { order: before.order, opener: () => switched.find(takesFocus) ?? before.opener() };
  });
}
