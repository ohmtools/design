// ohmtools/design: shadcn/src/components/ohmtools/responsive-dialog.tsx (copied by `ohmtools-design add`, do not edit)
import { useEffect, useEffectEvent, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import {
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Drawer } from "@/components/ui/drawer";
import { usePageSlot } from "@/components/ohmtools/app-shell";
import { Kept, KeptHere, useKept } from "@/components/ohmtools/kept";
import { PanelHeader } from "@/components/ohmtools/panel-header";
import {
  PhoneDrawerContent,
  dismissible,
  leave,
  usePopupBack,
} from "@/components/ohmtools/phone-drawer";
import { bottomBar } from "@/lib/ohmtools/bottom-bar-height";
import { slideIn } from "@/lib/ohmtools/motion";
import {
  firstTabbable,
  focusAfter,
  focusInSight,
  goesBack,
  unlessFocused,
} from "@/lib/ohmtools/page-focus";
import { useStep } from "@/lib/ohmtools/steps";
import { useInTurn, useOpening } from "@/lib/ohmtools/use-back";

export function ResponsiveDialog({
  open,
  onOpenChange,
  onCancel,
  title,
  description,
  footer,
  page = false,
  closeLabel = "Close",
  backLabel = "Back",
  initialFocus,
  className,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCancel?: () => void;
  title: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  page?: boolean;
  closeLabel?: string;
  backLabel?: string;
  initialFocus?: InitialFocus;
  className?: string;
  children?: ReactNode;
}) {
  const narrow = useStep() === "narrow";
  const paged = narrow && page;
  const dismiss = onCancel ?? "block";
  const cancel = onCancel && (() => leave(onCancel, onOpenChange));
  const opening = useOpening(open);
  const slot = usePageSlot(open && paged, cancel, opening);
  const onPage = paged && slot !== null;
  const inTurn = useInTurn(open && !onPage, opening, narrow);
  usePopupBack(open && !paged, dismiss, onOpenChange, opening);
  const popup = useRef<HTMLDivElement>(null);
  const keep = useKept(open);
  const place = <KeptHere keep={keep} />;
  const kept = (
    <Kept
      keep={keep}
      frame={`${narrow} ${inTurn}`}
      scrim={onPage || (narrow && !page) ? undefined : "dimmed"}
    >
      {children}
    </Kept>
  );

  return (
    <>
      <Drawer
        // Its popup goes with the turn: Base UI would never finish closing it.
        key={String(onPage)}
        open={open && !onPage}
        onOpenChange={dismissible(dismiss, onOpenChange)}
        showSwipeHandle={dismiss !== "block"}
      >
        {!onPage &&
          inTurn &&
          (narrow ? (
            <PhoneDrawerContent
              title={title}
              description={description}
              initialFocus={initialFocus}
              finalFocus={focusAfter(opening)}
              footer={footer}
              className={className}
            >
              {place}
            </PhoneDrawerContent>
          ) : (
            <DialogContent
              showCloseButton={onCancel !== undefined}
              ref={popup}
              closeLabel={closeLabel}
              initialFocus={unlessFocused(
                popup,
                initialFocus ??
                  ((openedBy) => focusInSight(popup.current, opening.turned ? "touch" : openedBy)),
              )}
              finalFocus={focusAfter(opening)}
              onScroll={({ target, currentTarget }) => {
                if (target === currentTarget)
                  currentTarget.toggleAttribute("data-scrolled", currentTarget.scrollTop > 0);
              }}
              className={cn(
                "max-h-[calc(100dvh-1.5rem)] overflow-y-auto",
                // The bottom margin lets the close button stay in view beyond the header's row.
                "*:data-[slot=dialog-close]:sticky *:data-[slot=dialog-close]:-top-2 *:data-[slot=dialog-close]:-right-2 *:data-[slot=dialog-close]:col-start-1 *:data-[slot=dialog-close]:row-start-1 *:data-[slot=dialog-close]:-mt-2 *:data-[slot=dialog-close]:-mr-2 *:data-[slot=dialog-close]:-mb-[99999px] *:data-[slot=dialog-close]:justify-self-end data-scrolled:*:data-[slot=dialog-close]:backdrop-blur-md",
                className,
              )}
            >
              <DialogHeader
                className={cn("col-start-1 row-start-1", onCancel === undefined && "pr-0")}
              >
                <DialogTitle>{title}</DialogTitle>
                {description && <DialogDescription>{description}</DialogDescription>}
              </DialogHeader>
              {place}
              {footer && <DialogFooter>{footer}</DialogFooter>}
            </DialogContent>
          ))}
        {!page && kept}
      </Drawer>
      {open &&
        onPage &&
        createPortal(
          <DialogPage
            title={title}
            description={description}
            footer={footer}
            onCancel={cancel}
            backLabel={backLabel}
            initialFocus={initialFocus}
            className={className}
          >
            {place}
          </DialogPage>,
          slot,
        )}
      {/* On a page a drawer inside it would take the closed one above for one it lies on. */}
      {page && kept}
    </>
  );
}

type InitialFocus = React.ComponentProps<typeof DialogContent>["initialFocus"];

function DialogPage({
  title,
  description,
  footer,
  onCancel,
  backLabel,
  initialFocus,
  className,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  onCancel?: () => void;
  backLabel: string;
  initialFocus?: InitialFocus;
  className?: string;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const focusFirst = useEffectEvent(() => {
    if (!ref.current || !scroller.current) return;
    const asked = unlessFocused(ref, initialFocus ?? scroller)("");
    if (asked === false) return;
    const first = asked === true ? firstTabbable(scroller.current) : asked;
    if (!first || first === scroller.current) scroller.current.tabIndex = -1;
    (first ?? scroller.current).focus({ preventScroll: true });
  });
  useEffect(() => {
    if (!ref.current) return;
    slideIn(ref.current, 1, { distance: 48 });
    // The content comes just after the page.
    queueMicrotask(() => focusFirst());
  }, []);
  useEffect(() => {
    if (!onCancel) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!ref.current || !goesBack(event, ref.current)) return;
      event.preventDefault();
      onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      tabIndex={-1}
      className="absolute inset-0 z-10 flex flex-col bg-background pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] outline-none"
    >
      <PanelHeader
        title={<span id={titleId}>{title}</span>}
        onBack={onCancel}
        backLabel={backLabel}
      />
      <div
        ref={scroller}
        // Tab reaches a scroller without controls, but not one with a `tabindex` of -1.
        onBlur={({ target, currentTarget }) => {
          if (target === currentTarget && document.hasFocus()) target.removeAttribute("tabindex");
        }}
        className={cn(
          "relative flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4 [&[tabindex]]:outline-none",
          className,
        )}
      >
        {description && (
          <p id={descriptionId} className="text-sm text-muted-foreground">
            {description}
          </p>
        )}
        {children}
      </div>
      {footer && (
        <div
          ref={bottomBar}
          className="flex shrink-0 flex-col-reverse gap-2 border-t px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] *:data-[slot=button]:h-11 *:data-[slot=button]:w-full"
        >
          {footer}
        </div>
      )}
    </div>
  );
}
