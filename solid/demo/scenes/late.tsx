import { AppShell } from "~/components/ohmtools/app-shell";
import { PopupItem, PopupMenu } from "~/components/ohmtools/popup-menu";
import { Button } from "~/components/ui/button";
import { createOffline } from "~/lib/ohmtools/updates";

const TEXTS = {
  updateReady: "A new version is available.",
  partMissing: "Part of the app is missing.",
  reload: "Reload",
};

/** An app whose files a test keeps back */
export default function Late() {
  // The demo has no service worker.
  createOffline("/sw.js", { text: (key) => TEXTS[key] });
  return (
    <AppShell
      locale="en"
      title="Late"
      brand="Late"
      actions={
        <PopupMenu
          title="Actions"
          trigger={(trigger) => <Button {...trigger}>Actions</Button>}
        >
          <PopupItem onSelect={() => {}}>Add ten</PopupItem>
        </PopupMenu>
      }
    >
      <p>Content</p>
    </AppShell>
  );
}
