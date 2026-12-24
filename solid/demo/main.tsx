import { lazy, Loading } from "solid-js";
import { render, type JSX } from "@solidjs/web";
import { App } from "./App";
import "./demo.css";

// `?scene=<name>` shows demo/scenes/<name>.tsx, for the browser tests.
const scenes = import.meta.glob<{ default: () => JSX.Element }>("./scenes/*.tsx");
const scene = new URLSearchParams(location.search).get("scene");
const Shown = scene ? lazy(scenes[`./scenes/${scene}.tsx`]!) : App;

render(
  () => (
    <Loading>
      <Shown />
    </Loading>
  ),
  document.getElementById("root")!,
);
