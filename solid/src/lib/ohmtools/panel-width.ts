import { useWindowSize } from "@solid-primitives/resize-observer";
import { type Accessor, createEffect, createMemo, createRoot, createSignal } from "solid-js";
import { type Column, shownWidth, sizedTo, storedWidth } from "./panel-rules";

export type WidthRange = {
  /** Default 280 */
  min?: number;
  /** Default 480 */
  max?: number;
  /** Default 340, kept within the range */
  initial?: number;
};

const within = (width: number, min: number, max: number) => Math.max(min, Math.min(width, max));

export function widthBounds({ min = 280, max = 480, initial = 340 }: WidthRange = {}) {
  return { min, max, initial: within(initial, min, max) };
}

/** Storage throws where the browser keeps nothing: blocked cookies, a full disk. */
function attempt<T>(access: () => T): T | undefined {
  try {
    return access();
  } catch {
    return undefined;
  }
}

type Remembered = {
  width: Accessor<number | undefined>;
  remember: (width: number | undefined) => void;
};

// One per key for as long as the page is open: without storage the width lasts that long.
const allRemembered = new Map<string, Remembered>();

function rememberedWidth(key: string): Remembered {
  const known = allRemembered.get(key);
  if (known) return known;
  const [width, setWidth] = createSignal(
    storedWidth(attempt(() => localStorage.getItem(key)) ?? ""),
  );
  const remember = (next: number | undefined) => {
    setWidth(next);
    attempt(() =>
      next === undefined ? localStorage.removeItem(key) : localStorage.setItem(key, String(next)),
    );
  };
  const made: Remembered = { width, remember };
  allRemembered.set(key, made);
  return made;
}

// One window, one half of it for all columns.
const { columns, setColumns, sized, setSized } = createRoot(() => {
  const [columns, setColumns] = createSignal<readonly Column[]>([]);
  const [sized, setSized] = createSignal<Column>();
  return { columns, setColumns, sized, setSized };
});

export type PanelColumn = {
  /** The width shown, in px. In a narrow window or beside another column it may be less than asked for. */
  width: Accessor<number>;
  bounds: Accessor<{ min: number; max: number; initial: number }>;
  /** The person asks for a width; this device remembers what they get. */
  resize: (width: number) => void;
  /** Back to the initial width, which this device does not remember: a later version may have another. */
  reset: () => void;
};

/**
 * The width of a panel while it is a column beside the content. All columns together leave the content
 * half of the window.
 */
export function createColumn(options: {
  shown: Accessor<boolean>;
  storageKey: Accessor<string>;
  range: Accessor<WidthRange | undefined>;
}): PanelColumn {
  const windowSize = useWindowSize();
  const room = () => windowSize.width / 2;
  const bounds = createMemo(() => widthBounds(options.range()));
  const own = createMemo(() => rememberedWidth(options.storageKey()));
  const column: Column = {
    get min() {
      return bounds().min;
    },
    get asks() {
      const { min, max, initial } = bounds();
      return within(own().width() ?? initial, min, max);
    },
  };
  createEffect(options.shown, (shown) => {
    if (!shown) return undefined;
    setColumns((all) => [...all, column]);
    return () => {
      setColumns((all) => all.filter((one) => one !== column));
      setSized((last) => (last === column ? undefined : last));
    };
  });
  const other = () => columns().find((one) => one !== column);

  const width = createMemo(() =>
    shownWidth(column, { other: other(), sized: sized(), room: room() }),
  );
  return {
    bounds,
    width,
    resize: (width) => {
      const next = sizedTo(width, bounds(), { other: other(), room: room() });
      setSized(() => column);
      own().remember(next === bounds().initial ? undefined : next);
    },
    reset: () => own().remember(undefined),
  };
}
