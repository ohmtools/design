import { type Accessor, createContext, createMemo, createSignal, useContext } from "solid-js";
import { type Covering, topmost } from "@/lib/ohmtools/covers";

export type Shell = {
  /** Holds the views and their controls */
  views: Accessor<HTMLElement | undefined>;
  /** Holds the panels, right of the content */
  aside: Accessor<HTMLElement | undefined>;
  /** Holds what covers the shell: the settings, pages of an app's own */
  covers: Accessor<HTMLElement | undefined>;
  /** What covers the shell and is on top. While there is one, everything else in the shell is `inert`. */
  top: Accessor<Covering | undefined>;
  /** Reports a cover; the function returned takes it back */
  cover: (covering: Covering) => () => void;
};

export const ShellContext = createContext<Shell>();
export const useShell = () => useContext(ShellContext);

/** What `top` and `cover` of a shell need; `AppShell` calls it once. */
export function createCovers(): Pick<Shell, "top" | "cover"> {
  const [covers, setCovers] = createSignal<readonly Covering[]>([]);
  const top = createMemo(() => topmost(covers()));
  return {
    top,
    cover: (covering) => {
      setCovers((all) => [...all, covering]);
      return () => setCovers((all) => all.filter((one) => one !== covering));
    },
  };
}
