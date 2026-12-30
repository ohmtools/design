import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "@/components/ohmtools/theme-provider";
import { keepFieldsAboveKeyboard } from "@/lib/ohmtools/keyboard";
import { App } from "./App.tsx";
import { Controls } from "./Controls.tsx";
import "./demo.css";

keepFieldsAboveKeyboard();

const scene = new URLSearchParams(location.search).get("scene");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      {scene === "controls" ? <Controls /> : <App />}
    </ThemeProvider>
  </StrictMode>,
);
