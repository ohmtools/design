// ohmtools/design: shadcn/src/lib/ohmtools/use-back.ts (copied by `ohmtools-design add`, do not edit)
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { showInTurn } from "@/lib/ohmtools/in-turn";
import { withoutMotion } from "@/lib/ohmtools/motion";
import { focusTrail } from "@/lib/ohmtools/page-focus";
import { nextOpening, openLevel, type Layer } from "@/lib/ohmtools/page-history";
import { currentStep, useStep, type Step } from "@/lib/ohmtools/steps";

export type Opening = {
  order: number;
  focusBefore: readonly HTMLElement[];
  // The phone was: another element shows it now, opened without the focus on what opened it.
  turned: boolean;
  // Asked as an element goes: open still, another one takes its place.
  turning?: () => boolean;
  // The app's own `Suspense` has hidden it while open: Base UI then forgets what had the focus.
  hidden?: boolean;
};

type OpeningState = Omit<Opening, "turning"> & { open: boolean; step: Step };

const openingFrom = (state: OpeningState) => ({
  ...state,
  turning: () => state.open && state.step !== currentStep(),
});

export function useOpening(open: boolean): Opening {
  const step = useStep();
  const [last, setLast] = useState(() =>
    openingFrom({ open: false, step, order: 0, focusBefore: [], turned: false }),
  );
  let next = last;
  if (last.open !== open) {
    next = openingFrom(
      open
        ? {
            open,
            step,
            order: nextOpening(),
            focusBefore: focusTrail(),
            turned: false,
            hidden: false,
          }
        : { ...last, open },
    );
  } else if (last.step !== step) next = openingFrom({ ...last, step, turned: open || last.turned });
  if (next !== last) setLast(next);
  useShownAgain(() => setLast((one) => (one.open ? openingFrom({ ...one, hidden: true }) : one)));
  return next;
}

// Runs as `Suspense` or `Activity` shows the component again: layout effects start anew then.
function useShownAgain(run: () => void) {
  const before = useRef(false);
  const again = useEffectEvent(run);
  useLayoutEffect(() => {
    if (before.current) again();
    before.current = true;
  }, []);
}

// `false` for a moment when an open popup is built anew: for another `place`, or because the turn
// has built one under it anew, which would cover it.
export function useInTurn(open: boolean, { order }: Opening, place: unknown): boolean {
  const step = useStep();
  const [shown, setShown] = useState<{ step: Step; place: unknown } | null>({ step, place });
  if (!open && (shown?.step !== step || shown.place !== place)) setShown({ step, place });
  const waits = open && (shown === null || shown.place !== place);
  const turned = open && shown?.step !== step;
  useLayoutEffect(() => {
    if (!waits && !turned) return;
    const show = (now: typeof shown) => flushSync(() => setShown(now));
    return showInTurn(order, (overAnother) => {
      show(!waits && overAnother ? null : { step, place });
      return waits;
    });
  }, [waits, turned, order, step, place]);
  return !waits;
}

export function useBack(
  open: boolean,
  layer: Layer,
  back: (() => void) | undefined,
  opening?: Opening,
) {
  const own = useOpening(open);
  const { order } = opening ?? own;
  const onBack = useEffectEvent((seen: boolean) => {
    if (!back) return false;
    if (seen) withoutMotion(back);
    else back();
    return true;
  });
  useEffect(
    () => (open ? openLevel(layer, (seen) => onBack(seen), order) : undefined),
    [open, layer, order],
  );
}
