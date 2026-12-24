import { type Accessor, createMemo } from "solid-js";
import { lastUsed, takesFocus } from "./last-used";
import { nextOpening } from "./page-history";

/** One time something is open, from the press to its closing, through every turn of the device */
export type Opening = {
  /** What was opened later lies over what was opened before. */
  order: number;
  /** What gets the focus as this closes: what opened it or, if that is gone, what was used before */
  opener: () => HTMLElement | undefined;
};

/**
 * Draws an opening each time `open` turns true. Who shows it gives the focus back: `Cover` does,
 * a popup says `finalFocus={() => opening.opener()}`.
 */
export function createOpening(open: Accessor<boolean>): Accessor<Opening | undefined> {
  const isOpen = createMemo(() => open());
  return createMemo(() => {
    if (!isOpen()) return undefined;
    const before = lastUsed();
    return { order: nextOpening(), opener: () => before.find(takesFocus) };
  });
}
