import { Search, Settings } from "@lucide/solid";
import { createSignal } from "solid-js";
import { AppShell } from "~/components/ohmtools/app-shell";
import { Expand } from "~/components/ohmtools/expand";
import { GitHubLink } from "~/components/ohmtools/github-link";
import { ViewControls, Views } from "~/components/ohmtools/views";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";
import { toast } from "~/lib/ohmtools/toast";

const VIEWS = ["Day", "Week", "Month"].map((label) => ({ value: label, label }));

export default function Shell() {
  const [view, setView] = createSignal("Day");
  const [searches, setSearches] = createSignal(0);
  const [update, setUpdate] = createSignal("waiting");
  let failures = 0;
  const fail = () =>
    toast.error(`Failed ${++failures} times`, { id: "failure", duration: Infinity });
  const lookForUpdates = () =>
    toast("New version", {
      duration: Infinity,
      action: { label: "Reload", onAction: () => setUpdate("done") },
      onDismiss: ({ reason }) => reason !== "action" && setUpdate("put off"),
    });
  return (
    <AppShell
      title="Planner"
      brand={<span class="truncate text-base font-semibold">Planner</span>}
      toastsLabel="Messages"
      actions={
        <>
          <Tooltip>
            <TooltipTrigger
              render={(part) => <Button {...part} variant="ghost" size="icon" />}
              onClick={() => setSearches((count) => count + 1)}
            >
              <Search />
            </TooltipTrigger>
            <TooltipContent>Search</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger render={(part) => <Button {...part} variant="ghost" size="icon" />}>
              <Settings />
            </TooltipTrigger>
            <TooltipContent>Settings</TooltipContent>
          </Tooltip>
        </>
      }
    >
      <Views label="Period" views={VIEWS} value={view()} onValueChange={setView} />
      <ViewControls>
        <Input aria-label="Filter" class="compact:w-40" />
        <Button variant="outline" class="compact:hidden">
          Today
        </Button>
      </ViewControls>
      <div class="flex flex-1 flex-col items-start gap-3 p-4">
        <h2 class="text-base font-semibold">{view()} view</h2>
        <p>{searches()} searches</p>
        <Button
          variant="outline"
          onClick={() => toast.success("Link copied", { description: "Paste it anywhere" })}
        >
          Copy link
        </Button>
        <Button variant="outline" onClick={() => toast("Gone soon", { duration: 1000 })}>
          Short message
        </Button>
        <Button variant="outline" onClick={fail}>
          Fail
        </Button>
        <Button variant="outline" onClick={lookForUpdates}>
          Look for updates
        </Button>
        <p>Update {update()}</p>
        <Expand title="Details">Everything in detail</Expand>
        <Expand title="Notes" defaultOpen>
          Written down
        </Expand>
        <GitHubLink href="https://github.com/ohmtools/design" label="Source code" />
        <Input aria-label="Comment" class="mt-auto shrink-0" />
      </div>
    </AppShell>
  );
}
