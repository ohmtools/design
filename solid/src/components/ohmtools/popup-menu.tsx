import type { ComponentProps, JSX } from "@solidjs/web";
import { createSignal, Loading, Show } from "solid-js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { cn } from "~/lib/utils";
import { focusPicked } from "./popup-focus";
import { DrawerTitle, LIST, PopupFrame } from "./popup-frame";
import { createOpenState, createPopup, type OpenState } from "./popup-root";

/** Gets what makes a control the trigger, to spread on it: `(trigger) => <Button {...trigger}>…</Button>` */
export type PopupTrigger = (trigger: ComponentProps<"button">) => JSX.Element;

/** What can be done with something. Choosing an entry runs it and closes the menu. */
export function PopupMenu(
  props: OpenState & {
    /** The name, which a phone's drawer also shows */
    title: string;
    /** The drawer does not show the title. */
    titleHidden?: boolean;
    trigger: PopupTrigger;
    /** The edge of the trigger it keeps to. Default "start" */
    align?: "start" | "center" | "end";
    class?: string;
    /** `PopupItem`, `PopupGroup`, `PopupSeparator`, `PopupChoice` */
    children: JSX.Element;
  },
) {
  const [trigger, setTrigger] = createSignal<HTMLElement>();
  const popup = createPopup({ place: "anchored", ...createOpenState(props), anchor: trigger });
  return (
    <DropdownMenu {...popup.root} modal={popup.narrow() || "pointer"}>
      <DropdownMenuTrigger ref={setTrigger} render={props.trigger} />
      <DropdownMenuContent
        {...popup.content}
        aria-label={props.title}
        align={props.align ?? "start"}
        class="compact:min-w-[max(8rem,var(--anchor-width))]"
      >
        <PopupFrame popup={popup} list class={cn(LIST, props.class)}>
          <DrawerTitle hidden={props.titleHidden}>{props.title}</DrawerTitle>
          <div class="flex flex-col narrow:-mx-2">
            <Loading>{props.children}</Loading>
          </div>
        </PopupFrame>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function PopupItem(props: {
  onSelect: () => void;
  destructive?: boolean;
  disabled?: boolean;
  icon?: JSX.Element;
  children: JSX.Element;
}) {
  return (
    <DropdownMenuItem
      onSelect={() => props.onSelect()}
      destructive={props.destructive}
      disabled={props.disabled}
    >
      {props.icon}
      <span class="min-w-0 flex-1">{props.children}</span>
    </DropdownMenuItem>
  );
}

/** Entries that belong together, under their label */
export function PopupGroup(props: { label: string; children: JSX.Element }) {
  return (
    <DropdownMenuGroup>
      <DropdownMenuLabel>{props.label}</DropdownMenuLabel>
      {props.children}
    </DropdownMenuGroup>
  );
}

export const PopupSeparator = () => <DropdownMenuSeparator />;

/** One choice among `PopupOption`s: the picked one has a tick, and the menu opens at it. */
export function PopupChoice(props: {
  /** The group's label */
  label?: string;
  value: string | undefined;
  onValueChange: (value: string) => void;
  children: JSX.Element;
}) {
  return (
    <DropdownMenuRadioGroup
      ref={focusPicked}
      value={props.value ?? null}
      onValueChange={(value) => props.onValueChange(value)}
    >
      <Show when={props.label}>{(label) => <DropdownMenuLabel>{label()}</DropdownMenuLabel>}</Show>
      {props.children}
    </DropdownMenuRadioGroup>
  );
}

export function PopupOption(props: { value: string; disabled?: boolean; children: JSX.Element }) {
  return (
    <DropdownMenuRadioItem value={props.value} disabled={props.disabled} closeOnSelect>
      {props.children}
    </DropdownMenuRadioItem>
  );
}
