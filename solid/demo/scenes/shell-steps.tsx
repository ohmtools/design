import { createMediaQuery } from "@solid-primitives/media";
import { createStep, QUERIES } from "~/lib/ohmtools/steps";

export default function ShellSteps() {
  const step = createStep();
  const others = {
    short: createMediaQuery(QUERIES.short),
    hover: createMediaQuery(QUERIES.hover),
    coarse: createMediaQuery(QUERIES.coarse),
    "two panels": createMediaQuery(QUERIES.twoPanels),
  };
  const holds = () =>
    Object.entries(others).flatMap(([name, matches]) =>
      matches() ? name : [],
    );
  return (
    <main class="p-4">
      <p>Script: {[step(), ...holds()].join(", ")}</p>
      <p>
        Style sheet: <span class="compact:hidden">narrow</span>
        <span class="hidden compact:inline wide:hidden">compact</span>
        <span class="hidden wide:inline">wide</span>
        <span class="hidden short:inline">, short</span>
      </p>
    </main>
  );
}
