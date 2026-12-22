// ohmtools/design: shadcn/src/lib/ohmtools/scrim.ts (copied by `ohmtools-design add`, do not edit)
import { createContext, use } from "react";

// What lies under a popup from here, where Base UI does not know it: `dimmed`, a scrim already,
// the popup's own is there for the press beside it, but clear. `plain`: none, though Base UI takes
// the popup for one inside another.
export type Scrim = "dimmed" | "plain" | undefined;

export const ScrimContext = createContext<Scrim>(undefined);

export const useScrim = () => use(ScrimContext);
