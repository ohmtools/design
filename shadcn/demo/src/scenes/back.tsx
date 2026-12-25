import { useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { Info, ListTree, Settings, SlidersHorizontal } from "lucide-react";
import { AppShell, usePage, useShell } from "@/components/ohmtools/app-shell";
import { Area, type AreaSection } from "@/components/ohmtools/area";
import { Page } from "@/components/ohmtools/page";
import { Panel } from "@/components/ohmtools/panel";
import { Popup, PopupItem } from "@/components/ohmtools/popup";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useArea, usePanels } from "@/lib/ohmtools/open-state";
import { useBack } from "@/lib/ohmtools/use-back";

export default function Back() {
  const panels = usePanels<"groups">();
  const settings = useArea();
  const [help, setHelp] = useState(new URLSearchParams(location.search).has("help"));
  const [importing, setImporting] = useState(false);
  const [cancelled, setCancelled] = useState(0);
  const [tour, setTour] = useState(true);
  const [clearing, setClearing] = useState(false);
  const search = useRef<HTMLInputElement>(null);

  const clear = () => {
    settings.hide();
    setClearing(true);
  };

  const sections: AreaSection[] = [
    {
      key: "general",
      icon: SlidersHorizontal,
      label: "General",
      content: <General onClear={clear} />,
    },
    { key: "about", icon: Info, label: "About", content: <p className="py-6">Version 1.0</p> },
  ];

  return (
    <AppShell
      title="Back"
      brand={<span className="font-heading text-base font-semibold">Back</span>}
      actions={
        <>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Groups"
            aria-pressed={panels.open.includes("groups")}
            onClick={() => panels.toggle("groups")}
          >
            <ListTree />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Settings"
            onClick={() => settings.toggle()}
          >
            <Settings />
          </Button>
        </>
      }
    >
      <div className="relative flex min-h-0 flex-1 flex-col items-start gap-4 overflow-y-auto p-4">
        <p>The content</p>
        <p>{cancelled} cancelled</p>
        <Label htmlFor="search">Search</Label>
        <Input
          id="search"
          ref={search}
          onKeyDown={(event) => event.key === "Enter" && setHelp(true)}
        />
        <Button variant="outline" onClick={() => setHelp(true)}>
          Help
        </Button>
        {tour && (
          <Button
            variant="outline"
            onClick={() => {
              setTour(false);
              setHelp(true);
            }}
          >
            Start the tour
          </Button>
        )}
        <Popup kind="menu" title="More" trigger={<Button variant="outline">More</Button>}>
          <PopupItem onSelect={() => setHelp(true)}>Open the help</PopupItem>
          <PopupItem onSelect={() => setImporting(true)}>Import a file</PopupItem>
        </Popup>
        <Subjects />
      </div>

      {help && (
        <Help
          onClose={() => setHelp(false)}
          onSearch={() => {
            flushSync(() => setHelp(false));
            search.current?.focus();
          }}
        />
      )}
      <Groups
        open={panels.isOpen("groups")}
        onClose={() => panels.hide("groups")}
        onSettings={() => settings.show()}
      />
      <Area state={settings} title="Settings" sections={sections} />
      <Popup
        kind="dialog"
        page
        open={importing}
        onOpenChange={setImporting}
        onCancel={() => setCancelled(cancelled + 1)}
        title="Import"
        footer={<Button onClick={() => setImporting(false)}>Import now</Button>}
      >
        <p>Pick what to import.</p>
      </Popup>
      <Popup
        kind="question"
        open={clearing}
        onOpenChange={setClearing}
        title="Delete all groups?"
        action="Delete them"
        destructive
        cancel="Keep them"
        onAction={() => setClearing(false)}
      />
    </AppShell>
  );
}

function Help({ onClose, onSearch }: { onClose: () => void; onSearch: () => void }) {
  const [contact, setContact] = useState(false);
  const [message, setMessage] = useState("");
  const opening = usePage(true, onClose);
  useBack(contact, "sub", () => setContact(false), opening);
  const { page } = useShell().slots;
  if (!page) return null;
  return createPortal(
    contact ? (
      <Page key="contact" title="Contact" onBack={() => setContact(false)} opening={opening}>
        <div className="flex flex-col gap-2 p-4">
          <Label htmlFor="message">Message</Label>
          <Input
            id="message"
            autoFocus
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Escape" || message === "") return;
              event.preventDefault();
              setMessage("");
            }}
          />
        </div>
      </Page>
    ) : (
      <Page key="help" title="Help" onBack={onClose} opening={opening}>
        <div className="flex flex-col items-start gap-4 p-4">
          <p>How it works</p>
          <Button variant="outline" onClick={() => setContact(true)}>
            Contact us
          </Button>
          <Button variant="outline" onClick={onSearch}>
            Search instead
          </Button>
        </div>
      </Page>
    ),
    page,
  );
}

function Groups({
  open,
  onClose,
  onSettings,
}: {
  open: boolean;
  onClose: () => void;
  onSettings: () => void;
}) {
  const [group, setGroup] = useState(false);
  const [sharing, setSharing] = useState(false);
  return (
    <Panel
      open={open}
      onClose={onClose}
      onBack={group ? () => setGroup(false) : undefined}
      title={group ? "Robotics" : "Groups"}
      storageKey="demo.back.groups"
    >
      <div className="flex flex-col items-start gap-4 py-4">
        {group ? (
          <Group />
        ) : (
          <>
            <Button variant="outline" onClick={() => setGroup(true)}>
              Show Robotics
            </Button>
            <Popup
              kind="popover"
              title="Share"
              open={sharing}
              onOpenChange={setSharing}
              trigger={<Button variant="outline">Share</Button>}
            >
              <a href="#shared" className="underline" onClick={() => setSharing(false)}>
                Shared groups
              </a>
            </Popup>
            <Button variant="outline" onClick={onSettings}>
              Open the settings
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                onClose();
                history.pushState(null, "", "#map");
              }}
            >
              Show on the map
            </Button>
          </>
        )}
      </div>
    </Panel>
  );
}

function Group() {
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [cancelled, setCancelled] = useState(0);
  return (
    <>
      <p>{cancelled} renames cancelled</p>
      <Button variant="outline" onClick={() => setRenaming(true)}>
        Rename
      </Button>
      <Button variant="outline" onClick={() => setUpdating(true)}>
        Update
      </Button>
      <Popup
        kind="dialog"
        open={renaming}
        onOpenChange={setRenaming}
        onCancel={() => setCancelled(cancelled + 1)}
        title="Rename the group"
        footer={<Button onClick={() => setRenaming(false)}>Save</Button>}
      >
        <Button variant="destructive" onClick={() => setDeleting(true)}>
          Delete it instead
        </Button>
        <Popup
          kind="question"
          open={deleting}
          onOpenChange={setDeleting}
          title="Delete Robotics?"
          action="Delete"
          destructive
          cancel="Keep"
          onAction={() => setDeleting(false)}
        />
      </Popup>
      <Popup
        kind="dialog"
        open={updating}
        onOpenChange={setUpdating}
        title="An update has to be answered"
        footer={<Button onClick={() => setUpdating(false)}>Done</Button>}
      />
    </>
  );
}

function General({ onClear }: { onClear: () => void }) {
  const [resetting, setResetting] = useState(false);
  return (
    <div className="flex flex-col items-start gap-4 py-6">
      <Button variant="outline" onClick={onClear}>
        Delete all groups
      </Button>
      <Button variant="outline" onClick={() => setResetting(true)}>
        Reset
      </Button>
      <Popup
        kind="question"
        open={resetting}
        onOpenChange={setResetting}
        title="Reset everything?"
        action="Reset all"
        cancel="Keep all"
        onAction={() => {
          setResetting(false);
          location.reload();
        }}
      />
    </div>
  );
}

function Subjects() {
  const [open, setOpen] = useState(false);
  const [subjects, setSubjects] = useState(["Maths", "Physics"]);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Subjects
      </Button>
      <Popup
        kind="dialog"
        open={open}
        onOpenChange={setOpen}
        onCancel={() => {}}
        title="All subjects"
        footer={<Button onClick={() => setOpen(false)}>Close the list</Button>}
      >
        {subjects.map((subject) => (
          <Popup
            key={subject}
            kind="menu"
            title={subject}
            trigger={<Button variant="outline">{subject}</Button>}
          >
            <PopupItem onSelect={() => setSubjects(subjects.filter((one) => one !== subject))}>
              Delete {subject}
            </PopupItem>
          </Popup>
        ))}
      </Popup>
    </>
  );
}
