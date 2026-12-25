import { lazy, Loading } from "solid-js";
import type { JSX } from "@solidjs/web";
import { followColorScheme } from "~/lib/ohmtools/color-scheme";
import "./demo.css";

// `?scene=<name>` shows scenes/<name>.tsx, for the browser tests; without one the main demo.
const scenes = import.meta.glob<{ default: () => JSX.Element }>(
  "./scenes/*.tsx",
);
const name = new URLSearchParams(location.search).get("scene") ?? "demo";
const Scene = lazy(scenes[`./scenes/${name}.tsx`]!);

followColorScheme();

export default function App() {
  return (
    <Loading>
      <Scene />
    </Loading>
  );
}
