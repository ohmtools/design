// ohmtools/design: shadcn/src/lib/ohmtools/in-turn.ts (copied by `ohmtools-design add`, do not edit)
type Waiting = { order: number; show: (overAnother: boolean) => boolean };

let waiting: Waiting[] = [];

// Base UI hides from screen readers what is there as a modal opens. Popups a turned phone
// shows anew all at once would hide each other, so they come one by one, the lowest first.
export function showInTurn(order: number, show: Waiting["show"]): () => void {
  const one = { order, show };
  if (waiting.length === 0) requestAnimationFrame(showAll);
  waiting.push(one);
  return () => {
    waiting = waiting.filter((other) => other !== one);
  };
}

function showAll() {
  let overAnother = false;
  while (waiting.length > 0) {
    const next = waiting.reduce((lowest, one) => (one.order < lowest.order ? one : lowest));
    waiting = waiting.filter((one) => one !== next);
    if (next.show(overAnother)) overAnother = true;
  }
}
