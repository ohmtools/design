// ohmtools/design: shadcn/src/lib/ohmtools/use-back.ts (copied by `ohmtools-design add`, do not edit)
import { useEffect, useEffectEvent } from "react";
import { withoutMotion } from "@/lib/ohmtools/motion";
import { openLevel, type Layer } from "@/lib/ohmtools/page-history";

// While `open`, the browser's back does `back` instead of leaving the app
// (`page-history.ts`): what the back arrow of a page of its own does. `layer`:
// the page, a sub view on it, or a dialog's page over both, each a level of its
// own.
export function useBack(open: boolean, layer: Layer, back: () => void) {
  const onBack = useEffectEvent((seen: boolean) => (seen ? withoutMotion(back) : back()));
  useEffect(() => (open ? openLevel(layer, (seen) => onBack(seen)) : undefined), [open, layer]);
}
