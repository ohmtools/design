import { useState, type ReactNode } from "react";
import { Info, Languages, ListTree, NotebookPen, Settings } from "lucide-react";
import { AppShell } from "@/components/ohmtools/app-shell";
import { Area, type AreaSection } from "@/components/ohmtools/area";
import { Expand } from "@/components/ohmtools/expand";
import { GitHubLink } from "@/components/ohmtools/github-link";
import { PageEditor } from "@/components/ohmtools/page-editor";
import { Panel } from "@/components/ohmtools/panel";
import { Popup, PopupItem } from "@/components/ohmtools/popup";
import { LanguageTabs, languageName } from "@/components/ohmtools/settings";
import { ViewControls, Views } from "@/components/ohmtools/views";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useArea, usePanels } from "@/lib/ohmtools/open-state";
import { toast } from "@/lib/ohmtools/toast";

const VIEWS = [
  { value: "popups", label: "Popups" },
  { value: "text", label: "Text" },
] as const;
type View = (typeof VIEWS)[number]["value"];

const SIZES = ["Small", "Medium", "Large"].map((size) => ({
  value: size,
  label: size,
}));
const LOCALES = ["de", "en"] as const;
const PARAGRAPHS = Array.from({ length: 30 }, (_, i) => `Paragraph ${i + 1}`);

export function App() {
  const [view, setView] = useState<View>("popups");
  const [locale, setLocale] = useState<(typeof LOCALES)[number]>("en");
  const [name, setName] = useState("Ada");
  const panels = usePanels<"groups" | "notes">({ max: 2 });
  const settings = useArea();

  const sections: AreaSection[] = [
    {
      key: "general",
      icon: Languages,
      label: "General",
      value: languageName(locale),
      content: (
        <div className="py-6">
          <LanguageTabs
            locales={LOCALES}
            value={locale}
            onChange={setLocale}
            label="Language"
          />
        </div>
      ),
    },
    {
      key: "about",
      icon: Info,
      label: "About",
      content: (
        <div className="py-6">
          <GitHubLink
            href="https://github.com/ohmtools/design"
            label="Source code"
          />
        </div>
      ),
    },
  ];

  return (
    <AppShell
      title="Demo"
      brand={
        <span className="truncate font-heading text-base font-semibold">
          Demo
        </span>
      }
      actions={
        <>
          <HeaderButton label="Groups" onClick={() => panels.toggle("groups")}>
            <ListTree />
          </HeaderButton>
          <HeaderButton label="Notes" onClick={() => panels.toggle("notes")}>
            <NotebookPen />
          </HeaderButton>
          <HeaderButton label="Settings" onClick={() => settings.toggle()}>
            <Settings />
          </HeaderButton>
        </>
      }
    >
      <Views value={view} onValueChange={setView} items={VIEWS} label="Views" />
      <ViewControls>
        <span>{view === "popups" ? "Seven groups" : "Thirty paragraphs"}</span>
      </ViewControls>

      {view === "popups" ? (
        <div className="relative flex min-h-0 flex-1 flex-col items-start gap-4 overflow-y-auto p-4">
          <PageEditor
            title="Edit the name"
            editLabel="Edit"
            summary={<span>Hello {name}</span>}
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
          </PageEditor>
          <Popups />
          <Expand title="More">What was folded away</Expand>
        </div>
      ) : (
        <div
          className="relative min-h-0 flex-1 overflow-y-auto p-4"
          tabIndex={0}
          role="region"
          aria-label="Long text"
        >
          {PARAGRAPHS.map((text) => (
            <p key={text} className="py-4">
              {text}
            </p>
          ))}
        </div>
      )}

      <Panel
        title="Groups"
        storageKey="demo.groups"
        open={panels.isOpen("groups")}
        onClose={() => panels.hide("groups")}
      >
        <div className="p-4">
          <Popup
            kind="menu"
            title="Group actions"
            trigger={<Button>Group actions</Button>}
          >
            <PopupItem onSelect={() => void toast("Group copied")}>
              Copy the group
            </PopupItem>
          </Popup>
        </div>
      </Panel>
      <Panel
        title="Notes"
        storageKey="demo.notes"
        open={panels.isOpen("notes")}
        onClose={() => panels.hide("notes")}
      >
        <div className="flex flex-col gap-2 p-4">
          <Label htmlFor="note">Note</Label>
          <Input id="note" defaultValue="" />
        </div>
      </Panel>

      <Area state={settings} title="Settings" sections={sections} />
    </AppShell>
  );
}

function Popups() {
  const [size, setSize] = useState("Medium");
  const [dialog, setDialog] = useState(false);
  const [question, setQuestion] = useState(false);
  const [items, setItems] = useState(3);
  const remove = () => {
    setItems(items - 1);
    toast("Item deleted", {
      action: { label: "Undo", onClick: () => setItems(items) },
    });
  };

  return (
    <div className="flex flex-col items-start gap-4">
      <p>{items} items</p>
      <Popup
        kind="menu"
        title="Actions"
        trigger={<Button variant="outline">Actions</Button>}
      >
        <PopupItem onSelect={remove}>Delete an item</PopupItem>
        <PopupItem onSelect={() => setQuestion(true)}>Delete all</PopupItem>
      </Popup>
      <Popup
        kind="select"
        title="Size"
        value={size}
        onValueChange={setSize}
        items={SIZES}
      />
      <Popup
        kind="popover"
        title="Details"
        trigger={<Button variant="outline">Details</Button>}
      >
        <p>Room 101</p>
      </Popup>
      <Button variant="outline" onClick={() => setDialog(true)}>
        New item
      </Button>
      <Popup
        kind="dialog"
        open={dialog}
        onOpenChange={setDialog}
        onCancel={() => toast("Cancelled")}
        title="New item"
        footer={
          <Button
            onClick={() => {
              setItems(items + 1);
              setDialog(false);
            }}
          >
            Create
          </Button>
        }
      >
        <Label htmlFor="item">Item</Label>
        <Input id="item" />
      </Popup>
      <Popup
        kind="question"
        open={question}
        onOpenChange={setQuestion}
        title="Delete all items?"
        action="Delete"
        destructive
        cancel="Keep"
        onAction={() => {
          setItems(0);
          setQuestion(false);
        }}
      />
    </div>
  );
}

function HeaderButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button variant="ghost" size="icon" aria-label={label} onClick={onClick}>
      {children}
    </Button>
  );
}
