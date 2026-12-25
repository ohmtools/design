import { type ComponentProps, Dynamic } from "@solidjs/web";
import { late } from "~/lib/ohmtools/late";

type Parts = typeof import("./popup-question-parts");
const parts = late(() => import("./popup-question-parts"));

/** Asks before something that cannot be undone. */
export const PopupQuestion = (props: ComponentProps<Parts["PopupQuestion"]>) => (
  <Dynamic component={parts()?.PopupQuestion} {...props} />
);
