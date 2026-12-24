import { type Accessor, createEffect, createMemo } from "solid-js";
import type { Opening } from "./opening";
import { type Layer, openLevel } from "./page-history";

export type Level = {
  layer: Layer;
  opening: Opening;
  /** Runs when the browser's back has left it. `true`: it acted; `false`: it stays open. */
  back: (shownByBrowser: boolean) => boolean;
};

/**
 * A level of the browser's back for as long as the function returns one. Another `layer` for the same
 * opening keeps the entry in the history.
 */
export function createLevel(level: Accessor<Level | undefined>): void {
  const layer = createMemo(() => level()?.layer);
  const order = createMemo(() => level()?.opening.order);
  createEffect(
    () => ({ layer: layer(), order: order() }),
    ({ layer, order }) => {
      if (!layer || !order) return undefined;
      const back = (shownByBrowser: boolean) => level()?.back(shownByBrowser) ?? false;
      return openLevel({ layer, order, back });
    },
  );
}
