import { type Accessor, createContext } from "solid-js";
import type { Words } from "./words";

/** The design's own words in the app's language. `AppShell` gives them. */
export const WordsContext = createContext<Accessor<Words>>();
