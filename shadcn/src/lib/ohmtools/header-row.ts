// Three 16px gaps and the 1px divider, less the 8px the actions reach into the padding.
const BETWEEN = 41;
// On short screens the views scroll in what is left of the row, down to about one tab.
const LEAST_VIEWS = 64;

export function fitsOneRow({
  room,
  brand,
  views,
  actions,
  short,
}: {
  room: number;
  brand: number;
  views: number;
  actions: number;
  short: boolean;
}): boolean {
  const needed = short ? Math.min(views, LEAST_VIEWS) : views;
  return views === 0 || brand + needed + actions + BETWEEN <= room;
}

type FocusIn = { currentTarget: Element; target: Element };

// Browsers leave a button that is partly in sight where it is. Not for a press, which would miss it,
// nor for a popup's content, whose events React hands on, too.
export function showFocused({ currentTarget, target }: FocusIn) {
  if (currentTarget.contains(target) && target.matches(":focus-visible"))
    target.scrollIntoView({ block: "nearest", inline: "nearest" });
}

export function showPicked(views: HTMLElement | undefined) {
  const picked = views?.querySelector("[aria-selected=true]");
  picked?.scrollIntoView({ block: "nearest", inline: "nearest" });
}
