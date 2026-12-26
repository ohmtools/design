import { AppShell } from "~/components/ohmtools/app-shell";
import { ViewControls } from "~/components/ohmtools/view-controls";
import { toast } from "~/lib/ohmtools/toasts";

toast("Welcome back", { id: "welcome", duration: Infinity });

export default function ShellBare() {
  return (
    <AppShell
      locale="en"
      title="Reader"
      brand={<span class="truncate text-base font-semibold">Reader</span>}
    >
      <ViewControls>{undefined}</ViewControls>
      <div class="relative min-h-0 flex-1 overflow-y-auto p-4">
        Nothing to switch
      </div>
    </AppShell>
  );
}
