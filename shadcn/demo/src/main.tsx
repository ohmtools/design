import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "@/components/ohmtools/theme-provider";
import { keepFieldsAboveKeyboard } from "@/lib/ohmtools/keyboard";
import { App } from "./App.tsx";
import "./demo.css";

keepFieldsAboveKeyboard();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </StrictMode>,
);
