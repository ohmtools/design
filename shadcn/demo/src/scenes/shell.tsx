import { useState, type ReactNode } from "react";
import { Search, Settings } from "lucide-react";
import { AppShell } from "@/components/ohmtools/app-shell";
import { Expand } from "@/components/ohmtools/expand";
import { GitHubLink } from "@/components/ohmtools/github-link";
import { Popup } from "@/components/ohmtools/popup";
import { ViewControls, Views } from "@/components/ohmtools/views";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "@/lib/ohmtools/toast";

const VIEWS = [
  { value: "Day", label: "Day" },
  { value: "Week", label: "Week" },
  { value: "Month", label: "Month" },
] as const;

export default function Shell() {
  const [view, setView] = useState<(typeof VIEWS)[number]["value"]>("Day");
  const [searches, setSearches] = useState(0);
  return (
    <TooltipProvider>
      <AppShell
        title="Planner"
        brand={<span className="text-base font-semibold">Planner</span>}
        actions={
          <>
            <HeaderButton label="Search" onClick={() => setSearches(searches + 1)}>
              <Search />
            </HeaderButton>
            <HeaderButton label="Settings">
              <Settings />
            </HeaderButton>
          </>
        }
        toasterLabel="Messages"
      >
        <Views value={view} onValueChange={setView} items={VIEWS} label="Period" />
        <ViewControls narrow={<Button variant="outline">Today</Button>}>
          <Input aria-label="Filter" className="compact:w-40" />
        </ViewControls>
        <div className="relative flex min-h-0 flex-1 flex-col items-start gap-3 overflow-y-auto p-4">
          <h2 className="text-base font-semibold">{view} view</h2>
          <p>{searches} searches</p>
          <Toasts />
          <FormDialog />
          <Expand title="Details">Everything in detail</Expand>
          <Expand title="Notes" defaultOpen>
            Written down
          </Expand>
          <GitHubLink href="https://github.com/ohmtools/design" label="Source code" />
          <Input aria-label="Comment" className="mt-auto shrink-0" />
        </div>
      </AppShell>
    </TooltipProvider>
  );
}

function Toasts() {
  const [update, setUpdate] = useState("waiting");
  const [failures, setFailures] = useState(0);
  const fail = () => {
    setFailures(failures + 1);
    toast.error(`Failed ${failures + 1} times`, { id: "failure", duration: Infinity });
  };
  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => toast.success("Link copied", { description: "Paste it anywhere" })}>
        Copy link
      </Button>
      <Button onClick={() => toast("Gone soon", { duration: 1000 })}>Short message</Button>
      <Button onClick={fail}>Fail</Button>
      <Button
        onClick={() =>
          toast("New version", {
            duration: Infinity,
            closeButton: true,
            action: { label: "Reload", onClick: () => setUpdate("done") },
            onDismiss: () => setUpdate("put off"),
          })
        }
      >
        Look for updates
      </Button>
      <p className="w-full">Update {update}</p>
    </div>
  );
}

function FormDialog() {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(false);
  const show = (page: boolean) => {
    setPage(page);
    setOpen(true);
  };
  return (
    <>
      <Button variant="outline" onClick={() => show(false)}>
        New entry
      </Button>
      <Button variant="outline" onClick={() => show(true)}>
        Long form
      </Button>
      <Popup
        kind="dialog"
        title={page ? "Long form" : "New entry"}
        open={open}
        onOpenChange={setOpen}
        onCancel={() => {}}
        page={page}
        footer={
          <Button
            onClick={() =>
              toast("Entry checked", {
                duration: Infinity,
                action: { label: "Understood", onClick: () => {} },
              })
            }
          >
            Check entry
          </Button>
        }
      >
        <div className="h-60" />
        <Input aria-label="Room" />
      </Popup>
    </>
  );
}

function HeaderButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<Button variant="ghost" size="icon" aria-label={label} onClick={onClick} />}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
