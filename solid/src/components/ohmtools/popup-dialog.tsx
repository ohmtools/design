import { type ComponentProps, Dynamic } from "@solidjs/web";
import { late } from "~/lib/ohmtools/late";

type Parts = typeof import("./popup-dialog-parts");
const parts = late(() => import("./popup-dialog-parts"));

/** A task with an end: what is put in counts only with the main button. */
export const PopupDialog = (props: ComponentProps<Parts["PopupDialog"]>) => (
  <Dynamic component={parts()?.PopupDialog} {...props} />
);
