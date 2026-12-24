import { render } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { onSettled, type ParentProps } from "solid-js";
import { watchPresses } from "~/lib/ohmtools/double-press";
import { rememberUse } from "~/lib/ohmtools/last-used";
import { WORDS } from "~/lib/ohmtools/words";
import { WordsContext } from "~/lib/ohmtools/words-context";

function App(props: ParentProps) {
  onSettled(() => {
    const stop = [rememberUse(), watchPresses()];
    return () => stop.forEach((one) => one());
  });
  return <WordsContext value={() => WORDS.en}>{props.children}</WordsContext>;
}

/** For a test without `AppShell`: gives a popup or a calendar what they need from it */
export const renderInApp = (ui: () => JSX.Element) => render(ui, { wrapper: App });
