import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "@/components/ohmtools/theme-provider";
import { keepFieldsAboveKeyboard } from "@/lib/ohmtools/keyboard";
import { App } from "./App.tsx";
import "./demo.css";

keepFieldsAboveKeyboard();

// `?scene=<name>` shows src/scenes/<name>.tsx, for the browser tests.
const scenes = import.meta.glob<{ default: () => React.ReactNode }>("./scenes/*.tsx");
const scene = new URLSearchParams(location.search).get("scene");
const Shown = scene ? lazy(scenes[`./scenes/${scene}.tsx`]!) : App;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <Suspense>
        <Shown />
      </Suspense>
    </ThemeProvider>
  </StrictMode>,
);
