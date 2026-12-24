import { type Accessor, createContext, useContext } from "solid-js";

export type Shell = {
  /** Holds the views and their controls */
  views: Accessor<HTMLElement | undefined>;
  /** Holds the panels, right of the content */
  aside: Accessor<HTMLElement | undefined>;
  /** Holds what covers the shell: the settings, pages of an app's own */
  covers: Accessor<HTMLElement | undefined>;
};

export const ShellContext = createContext<Shell>();
export const useShell = () => useContext(ShellContext);
