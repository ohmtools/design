import { useState } from "react";
import { AppShell } from "@/components/ohmtools/app-shell";
import { PageEditor } from "@/components/ohmtools/page-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function PanelsEditor() {
  const [count, setCount] = useState(0);
  return (
    <AppShell title="Editor" brand={<span className="font-semibold">Editor</span>}>
      <div className="flex flex-col gap-6 p-4">
        <PageEditor title="Functions" editLabel="Edit" summary="f(t) = 1">
          <div className="flex flex-col gap-2">
            <Label htmlFor="formula">Formula</Label>
            <Input id="formula" />
          </div>
        </PageEditor>
        <PageEditor fits title="Names" editLabel="Edit the names" summary="Ada">
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" />
          </div>
        </PageEditor>
        <div className="flex items-center gap-4">
          <Button onClick={() => setCount(count + 1)}>Add one</Button>
          <p>Count: {count}</p>
        </div>
      </div>
    </AppShell>
  );
}
