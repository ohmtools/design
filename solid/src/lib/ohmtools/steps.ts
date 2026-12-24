import { createMediaQuery } from "@solid-primitives/media";
import type { Accessor } from "solid-js";

export type Step = "narrow" | "compact" | "wide";

/** The style sheet's variants say the same. */
export const QUERIES = {
  compact: "(width >= 40rem), (height < 600px) and (orientation: landscape)",
  wide: "(width >= 64rem)",
  short: "(height < 600px) and (orientation: landscape)",
  twoPanels: "(width >= 100rem)",
  hover: "(hover: hover)",
  coarse: "(pointer: coarse)",
} as const;

const stepOf = (wide: boolean, compact: boolean): Step =>
  wide ? "wide" : compact ? "compact" : "narrow";

/** The step of the window, following changes */
export function createStep(): Accessor<Step> {
  const wide = createMediaQuery(QUERIES.wide);
  const compact = createMediaQuery(QUERIES.compact);
  return () => stepOf(wide(), compact());
}

/** The step just now, for event handlers and before the first render */
export const currentStep = (): Step =>
  stepOf(matchMedia(QUERIES.wide).matches, matchMedia(QUERIES.compact).matches);
