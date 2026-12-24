import type { Step } from "./steps";

/** How many panels stand side by side at most */
export type Room = 1 | 2;

/** How the screen moves to its next state: the names the style sheet knows */
export type PanelMovement = "panel" | "forward" | "back";

/** What there is room for of the open panels (oldest first): the ones opened last */
export const fitting = <Key>(open: readonly Key[], room: Room) =>
  open.length > room ? open.slice(-room) : open;

export const withPanel = <Key>(open: readonly Key[], panel: Key, room: Room) =>
  open.includes(panel) ? open : fitting([...open, panel], room);

export const withoutPanel = <Key>(open: readonly Key[], panel: Key) =>
  open.includes(panel) ? open.filter((one) => one !== panel) : open;

/** None for a sheet: it slides by itself. */
export function panelMovement<Key>(
  step: Step,
  before: readonly Key[],
  after: readonly Key[],
): PanelMovement | undefined {
  const same = before.length === after.length && before.every((one, i) => one === after[i]);
  if (same || step === "compact") return undefined;
  if (step === "wide") return "panel";
  return after.length > 0 ? "forward" : "back";
}

export type AreaPlace<Section> = {
  readonly open: boolean;
  /** Where the person went or worked. Without one pages show the list, the dialog its first section. */
  readonly section?: Section | undefined;
  /** The section the person was in last since the app was loaded */
  readonly seen?: Section | undefined;
};

export const reopened = <Section>(
  { seen }: AreaPlace<Section>,
  step: Step,
): AreaPlace<Section> => ({ open: true, section: step === "wide" ? seen : undefined, seen });

export const inSection = <Section>(section: Section): AreaPlace<Section> => ({
  open: true,
  section,
  seen: section,
});

export const inList = <Section>({ open, seen }: AreaPlace<Section>): AreaPlace<Section> => ({
  open,
  seen,
});

export const closedArea = <Section>(place: AreaPlace<Section>): AreaPlace<Section> => ({
  ...place,
  open: false,
});

/** Only the pages: the dialog comes and goes as every dialog. */
export function areaMovement<Section>(
  step: Step,
  before: AreaPlace<Section>,
  after: AreaPlace<Section>,
): PanelMovement | undefined {
  if (step === "wide" || (!before.open && !after.open)) return undefined;
  const depth = ({ open, section }: AreaPlace<Section>) =>
    open ? (section === undefined ? 1 : 2) : 0;
  if (depth(after) < depth(before)) return "back";
  return before.open && before.section === after.section ? undefined : "forward";
}

/** A column beside the content, in px. `asks` is the width the person gave it, within its bounds. */
export type Column = { readonly min: number; readonly asks: number };

/** `sized` is the column the person made wider or narrower last: it has its width before the other. */
type Beside = { other?: Column | undefined; sized?: Column | undefined; room: number };

/** The width of a column where all of them together have `room`, never less than its `min` */
export function shownWidth(column: Column, { other, sized, room }: Beside): number {
  const together = column.asks + (other?.asks ?? 0);
  const share =
    !other || together <= room || sized === column
      ? column.asks
      : sized === other
        ? room - other.asks
        : (room * column.asks) / together;
  return Math.floor(Math.max(column.min, Math.min(share, room - (other?.min ?? 0))));
}

/** What a column gets as the person asks for `width`: the other one gives way down to its `min`. */
export function sizedTo(
  width: number,
  { min, max }: { min: number; max: number },
  { other, room }: Omit<Beside, "sized">,
): number {
  return Math.floor(Math.max(min, Math.min(Math.round(width), max, room - (other?.min ?? 0))));
}

type Key = Pick<KeyboardEvent, "key" | "shiftKey" | "altKey" | "ctrlKey" | "metaKey">;

/** The width a key asks for on the edge of a column at the right, which grows to the left */
export function widthByKey(
  { key, shiftKey, altKey, ctrlKey, metaKey }: Key,
  { width, min, max }: { width: number; min: number; max: number },
): number | undefined {
  if (altKey || ctrlKey || metaKey) return undefined;
  const step = shiftKey ? 64 : 16;
  return new Map([
    ["ArrowLeft", width + step],
    ["ArrowRight", width - step],
    ["Home", min],
    ["End", max],
  ]).get(key);
}

/** What a device remembers: whole px as plain text. Anything else counts as nothing. */
export function storedWidth(text: string): number | undefined {
  return /^\d+$/.test(text) ? Number(text) : undefined;
}
