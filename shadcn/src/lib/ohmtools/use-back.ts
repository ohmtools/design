// ohmtools/design: shadcn/src/lib/ohmtools/use-back.ts (copied by `ohmtools-design add`, do not edit)
import { useEffect, useEffectEvent, useState } from "react";
import { withoutMotion } from "@/lib/ohmtools/motion";
import { nextOpening, openLevel, type Layer } from "@/lib/ohmtools/page-history";

// Counts what opens. A turned phone shows it as another element and keeps its number.
export function useOpening(open: boolean): number {
  const [last, setLast] = useState({ open: false, opening: 0 });
  if (last.open === open) return last.opening;
  const next = { open, opening: open ? nextOpening() : last.opening };
  setLast(next);
  return next.opening;
}

export function useBack(
  open: boolean,
  layer: Layer,
  back: (() => void) | undefined,
  opening?: number,
) {
  const own = useOpening(open);
  const at = opening ?? own;
  const onBack = useEffectEvent((seen: boolean) => {
    if (!back) return false;
    if (seen) withoutMotion(back);
    else back();
    return true;
  });
  useEffect(
    () => (open ? openLevel(layer, (seen) => onBack(seen), at) : undefined),
    [open, layer, at],
  );
}
