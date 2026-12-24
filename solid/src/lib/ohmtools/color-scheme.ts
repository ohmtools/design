import { createPrefersDark, makeMediaQueryListener } from "@solid-primitives/media";

const DARK = "(prefers-color-scheme: dark)";

/** Keeps the class `dark` in step with the device while the app is open; once, before `render`. */
export function followColorScheme() {
  const set = (dark: boolean) => document.documentElement.classList.toggle("dark", dark);
  set(matchMedia(DARK).matches);
  makeMediaQueryListener(DARK, ({ matches }) => set(matches));
}

/** Is it dark, following changes? For what is drawn on a canvas. */
export const createDark = createPrefersDark;
