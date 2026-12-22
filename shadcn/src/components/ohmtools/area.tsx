// ohmtools/design: shadcn/src/components/ohmtools/area.tsx (copied by `ohmtools-design add`, do not edit)
import { useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { usePage, useShell } from "@/components/ohmtools/app-shell";
import { SettingsDialog, SettingsPage, type SettingsSection } from "@/components/ohmtools/settings";
import type { AreaState } from "@/lib/ohmtools/open-state";
import { useStep } from "@/lib/ohmtools/steps";
import { useInTurn, useOpening } from "@/lib/ohmtools/use-back";

export type AreaSection = SettingsSection;

export function Area({
  state,
  title,
  sections,
  closeLabel = "Close",
  backLabel = "Back",
}: {
  state: AreaState;
  title: string;
  sections: readonly AreaSection[];
  closeLabel?: string;
  backLabel?: string;
}) {
  const { open, section, onSectionChange } = state;
  const onClose = () => state.hide();
  const step = useStep();
  const wide = step === "wide";
  const { slots, setSettingsPage } = useShell();
  const target = slots.page;
  const opening = useOpening(open);
  const inTurn = useInTurn(open, opening, wide);
  usePage(open && !wide, onClose, opening);
  useLayoutEffect(() => {
    if (!open || step !== "compact") return;
    setSettingsPage(opening.order);
    return () => setSettingsPage(0);
  }, [open, step, opening.order, setSettingsPage]);

  if (wide) {
    if (!inTurn) return null;
    return (
      <SettingsDialog
        open={open}
        onClose={onClose}
        title={title}
        sections={sections}
        section={section}
        onSectionChange={onSectionChange}
        opening={opening}
        closeLabel={closeLabel}
      />
    );
  }
  if (!open || !target) return null;
  return createPortal(
    <SettingsPage
      onClose={onClose}
      title={title}
      sections={sections}
      section={section}
      onSectionChange={onSectionChange}
      backLabel={backLabel}
      opening={opening}
    />,
    target,
  );
}
