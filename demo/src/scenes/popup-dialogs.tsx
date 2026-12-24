import { useRef, useState } from "react";
import { AppShell } from "@/components/ohmtools/app-shell";
import { Popup, PopupItem } from "@/components/ohmtools/popup";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const SIZES = ["Small", "Medium", "Large"].map((size) => ({ value: size, label: size }));
const LINES = Array.from({ length: 40 }, (_, i) => <p key={i}>Line {i + 1}</p>);
const LONG_TITLE = "A long title that has to make room for the close button in its corner";

type Shown = "edit" | "ask" | "explain" | "terms" | "long" | "rename" | "longAsk" | "reset";

export default function PopupDialogs() {
  const [shown, setShown] = useState<readonly Shown[]>([]);
  const [counts, setCounts] = useState({ cancelled: 0, saved: 0, deleted: 0 });
  const [size, setSize] = useState("Medium");
  const [quick, setQuick] = useState(false);
  const [locked, setLocked] = useState(false);
  const second = useRef<HTMLInputElement>(null);

  const count = (what: keyof typeof counts) =>
    setCounts((before) => ({ ...before, [what]: before[what] + 1 }));
  const set = (one: Shown) => (open: boolean) =>
    setShown((before) => [...before.filter((other) => other !== one), ...(open ? [one] : [])]);
  const popup = (one: Shown) => ({ open: shown.includes(one), onOpenChange: set(one) });
  const opener = (one: Shown, label: string) => (
    <Button variant="outline" onClick={() => set(one)(true)}>
      {label}
    </Button>
  );
  const cancel = () => count("cancelled");
  const footer = (one: Shown) => (
    <>
      <Button
        variant="ghost"
        onClick={() => {
          cancel();
          set(one)(false);
        }}
      >
        Cancel
      </Button>
      <Button
        onClick={() => {
          count("saved");
          set(one)(false);
        }}
      >
        Save
      </Button>
    </>
  );
  const erase = (one: Shown) => ({
    destructive: true,
    action: "Delete",
    cancel: "Keep",
    onCancel: cancel,
    onAction: () => {
      count("deleted");
      set(one)(false);
    },
  });

  return (
    <AppShell title="Dialogs" brand={<span>Dialogs</span>}>
      <div className="relative flex min-h-0 flex-1 flex-col items-start gap-4 overflow-y-auto p-4">
        <p>
          {counts.cancelled} cancelled, {counts.saved} saved, {counts.deleted} deleted
        </p>
        <p>Quick settings are {quick ? "open" : "closed"}</p>
        {opener("edit", "Edit item")}
        {opener("terms", "Terms")}
        {opener("long", "Long dialog")}
        {opener("rename", "Rename")}
        {opener("longAsk", "Long question")}
        <Popup kind="popover" title="Lines" trigger={<Button variant="outline">Read</Button>}>
          <div className="flex flex-col gap-4">{LINES}</div>
        </Popup>
        <Popup kind="popover" title="Find" trigger={<Button variant="outline">Find</Button>}>
          <Button variant="outline">All places</Button>
          <Input aria-label="Search" autoFocus />
        </Popup>
        <Popup
          kind="popover"
          title="Quick settings"
          titleHidden
          align="start"
          side="right"
          open={quick}
          onOpenChange={(open) => {
            if (open || !locked) setQuick(open);
          }}
          trigger={<Button variant="outline">Quick settings</Button>}
        >
          <Label htmlFor="nickname">Nickname</Label>
          <Input id="nickname" />
          <Button variant="outline" onClick={() => setLocked(!locked)}>
            {locked ? "Unlock" : "Lock"}
          </Button>
          {opener("reset", "Reset")}
        </Popup>
      </div>

      <Popup
        kind="dialog"
        {...popup("edit")}
        onCancel={cancel}
        title="Edit item"
        description="What it is called and how big it is."
        footer={footer("edit")}
      >
        <Label htmlFor="name">Name</Label>
        <Input id="name" defaultValue="Lamp" />
        <Popup kind="select" title="Size" value={size} onValueChange={setSize} items={SIZES} />
        <Popup kind="menu" title="More" trigger={<Button variant="outline">More</Button>}>
          <PopupItem onSelect={() => count("saved")}>Save a copy</PopupItem>
        </Popup>
        <Popup kind="popover" title="Colour" trigger={<Button variant="outline">Colour</Button>}>
          <p>Red as a brick</p>
        </Popup>
        {opener("explain", "Explain")}
        {opener("ask", "Delete item")}
      </Popup>
      <Popup
        kind="dialog"
        {...popup("explain")}
        onCancel={cancel}
        closeLabel="Close the explanation"
        title="Explanation"
      >
        <p>An item is a thing.</p>
      </Popup>
      <Popup
        kind="question"
        {...popup("ask")}
        title="Delete the item?"
        description="It cannot be brought back."
        {...erase("ask")}
      />
      <Popup
        kind="dialog"
        {...popup("terms")}
        title="Terms"
        footer={<Button onClick={() => set("terms")(false)}>Agree</Button>}
      >
        <p>There is no way around them.</p>
      </Popup>
      <Popup
        kind="dialog"
        {...popup("long")}
        onCancel={cancel}
        title={LONG_TITLE}
        footer={footer("long")}
      >
        <div className="flex flex-col gap-4">{LINES}</div>
        <Label htmlFor="comment">Comment</Label>
        <Input id="comment" />
      </Popup>
      <Popup
        kind="dialog"
        {...popup("rename")}
        onCancel={cancel}
        initialFocus={second}
        title="Rename"
        footer={footer("rename")}
      >
        <Label htmlFor="first">First name</Label>
        <Input id="first" />
        <Label htmlFor="second">Second name</Label>
        <Input id="second" ref={second} />
      </Popup>
      <Popup kind="question" {...popup("longAsk")} title="Delete all of it?" {...erase("longAsk")}>
        <div className="flex flex-col gap-4">{LINES}</div>
      </Popup>
      <Popup
        kind="question"
        {...popup("reset")}
        title="Reset everything?"
        action="Reset all"
        cancel="Keep all"
        onAction={() => set("reset")(false)}
      />
    </AppShell>
  );
}
