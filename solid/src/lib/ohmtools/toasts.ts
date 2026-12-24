import type { JSX } from "@solidjs/web";
import { createToaster } from "@ui-sdk/solid/toast";

/**
 * Raises a toast from anywhere, as UI SDK describes it: `toast("Saved")`, `toast.success(…)`,
 * `action`, `onDismiss`. One with `duration: Infinity` has a button to close it.
 */
export const toast = createToaster<JSX.Element>();

/** The same in the middle of an edge instead of the corner, for a message about the whole app */
export const centeredToast = {
  top: createToaster<JSX.Element>(),
  bottom: createToaster<JSX.Element>(),
};

/**
 * The class of a bar at a phone's bottom edge: toasts stand on it, not over it. Of several the last
 * in the document counts, one that is covered (`inert`) does not.
 */
export const BOTTOM_BAR = "narrow:not-in-[[inert]]:not-[[inert]]:[anchor-name:--bottom-bar]";
