import { useEffect } from "react";
import { AppShell } from "@/components/ohmtools/app-shell";
import { ViewControls } from "@/components/ohmtools/views";
import { toast } from "@/lib/ohmtools/toast";

export default function ShellBare() {
  useEffect(() => {
    toast("Welcome back", { id: "welcome", duration: Infinity });
  }, []);
  return (
    <AppShell title="Reader" brand="Reader">
      <ViewControls />
      <div className="relative min-h-0 flex-1 overflow-y-auto">
        <p className="p-4">Nothing to switch</p>
      </div>
    </AppShell>
  );
}
