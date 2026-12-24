import {
  COARSE_QUERY,
  HOVER_QUERY,
  SHORT_QUERY,
  TWO_PANELS_QUERY,
  useMedia,
  useStep,
} from "@/lib/ohmtools/steps";

export default function ShellSteps() {
  const answers = {
    short: useMedia(SHORT_QUERY),
    hover: useMedia(HOVER_QUERY),
    coarse: useMedia(COARSE_QUERY),
    "two panels": useMedia(TWO_PANELS_QUERY),
  };
  const asked = Object.entries(answers).flatMap(([name, yes]) => (yes ? [name] : []));
  return (
    <main className="p-4">
      <p>Script: {[useStep(), ...asked].join(", ")}</p>
      <p>
        Style sheet: <span className="compact:hidden">narrow</span>
        <span className="hidden compact:inline wide:hidden">compact</span>
        <span className="hidden wide:inline">wide</span>
        <span className="hidden short:inline">, short</span>
      </p>
    </main>
  );
}
