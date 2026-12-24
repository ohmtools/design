import { render } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import type { ParentProps } from "solid-js";
import { WORDS } from "~/lib/ohmtools/words";
import { WordsContext } from "~/lib/ohmtools/words-context";

const English = (props: ParentProps) => (
  <WordsContext value={() => WORDS.en}>{props.children}</WordsContext>
);

/** For a component that needs the shell's words, but no shell */
export const renderInEnglish = (ui: () => JSX.Element) => render(ui, { wrapper: English });
