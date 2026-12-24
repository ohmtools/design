/** Between brand, divider, views and actions, and the divider itself: as `AppShell` draws them */
const GAPS = 3 * 16 + 1;
/** Less shows no whole tab: then the views do not stay in the row even on a short screen. */
const LEAST_VIEWS = 64;

/**
 * Does one row hold brand, views and actions? In px, as wide as each would like to be, brand and actions
 * with the header's padding at their side. Where the screen is short the views may scroll in the row
 * instead, as a second one would take the height the content lacks.
 */
export function fitsOneRow(widths: {
  header: number;
  brand: number;
  views: number;
  actions: number;
  short: boolean;
}): boolean {
  const { header, brand, views, actions, short } = widths;
  if (!views) return true;
  const room = header - brand - actions - GAPS;
  return room >= (short ? Math.min(views, LEAST_VIEWS) : views);
}
