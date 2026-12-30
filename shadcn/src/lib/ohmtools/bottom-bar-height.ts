const bars = new Set<HTMLElement>();
const drawers = new Set<HTMLElement>();
let observer: ResizeObserver | undefined;

// Again whenever a page covers a bar or no longer does.
export function publishBarHeight() {
  let height = 0;
  for (const bar of bars)
    if (!bar.closest("[inert]")) height += bar.offsetHeight;
  // A drawer lies over the bars and stands on the on-screen keyboard.
  for (const drawer of drawers)
    if (!drawer.closest("[inert], [data-closed]")) {
      const { bottom } = getComputedStyle(drawer);
      height = Math.max(height, drawer.offsetHeight + parseFloat(bottom));
    }
  document.documentElement.style.setProperty("--bottom-bar", `${height}px`);
}

function follow(element: HTMLElement, all: Set<HTMLElement>) {
  observer ??= new ResizeObserver(publishBarHeight);
  all.add(element);
  observer.observe(element, { box: "border-box" });
  publishBarHeight();
  return () => {
    all.delete(element);
    observer?.unobserve(element);
    publishBarHeight();
  };
}

export function bottomBar(element: HTMLElement | null) {
  if (element) return follow(element, bars);
}

export function phoneDrawer(element: HTMLElement | null) {
  if (!element) return;
  const stop = follow(element, drawers);
  const changes = new MutationObserver(publishBarHeight);
  changes.observe(element, { attributeFilter: ["data-closed"] });
  // Base UI writes the keyboard's height on the element around it.
  if (element.parentElement)
    changes.observe(element.parentElement, { attributeFilter: ["style"] });
  return () => {
    changes.disconnect();
    stop();
  };
}
