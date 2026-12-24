import { createSignal } from "solid-js";
import { AppShell } from "~/components/ohmtools/app-shell";
import { ViewControls, Views } from "~/components/ohmtools/views";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";

const VIEWS = ["Day", "Week", "Month"].map((label) => ({ value: label, label }));

export default function Shell() {
  const [view, setView] = createSignal("Day");
  const [searches, setSearches] = createSignal(0);
  return (
    <AppShell
      title="Planner"
      brand="Planner"
      actions={
        <>
          <Button variant="ghost" onClick={() => setSearches((count) => count + 1)}>
            Search
          </Button>
          <Button variant="ghost">Settings</Button>
        </>
      }
    >
      <Views label="Period" views={VIEWS} value={view()} onChange={setView} />
      <ViewControls>
        <Input aria-label="Filter" class="compact:w-40" />
        <Button class="compact:hidden">Today</Button>
      </ViewControls>
      <div class="flex flex-1 flex-col items-start gap-3 p-4">
        <h2>{view()} view</h2>
        <p>{searches()} searches</p>
        <Input aria-label="Comment" class="mt-auto" />
      </div>
    </AppShell>
  );
}
