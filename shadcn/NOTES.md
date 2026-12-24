# Hand-edits to shadcn's components

shadcn generates the components in `components/ui/`; these hand-edits are
part of the design (zeiteisen's `src/components/ui/NOTES.md`) and go back in
after every regeneration:

- `uppercase` and `tracking-wider` / `tracking-widest` stripped.
- `Button` variant `destructive`: filled red, `bg-red text-red-foreground`,
  under the pointer 10 % black in the red. shadcn's `/90` lets the ground
  through, which over white took the text below 4.5:1.
- `AlertDialogCancel` defaults to `ghost`.
- The overlays of `Dialog`, `AlertDialog`, `Sheet` and `Drawer`: a plain
  scrim, `bg-black/40 dark:bg-black/70`, no blur. In the content of a sheet or
  a dialog it is clear, one scrim is enough, but it is there: a press beside
  the popup is its own (`useScrim`, `lib/ohmtools/scrim.ts`; Base UI leaves out
  the scrim of a dialog in a dialog, and the press did nothing).
- `popup-glass` instead of `bg-popover` (and shadcn's shadow) on
  `PopoverContent`, `DialogContent`, `AlertDialogContent`, `SheetContent`,
  `DrawerContent` (its bleed the same glass colour) and `SelectContent`
  (its `before:` blur layer removed); the ring `ring-foreground/30`, on
  sheets and drawers `border-foreground/30`. Sonner's toasts:
  `--normal-bg` the glass colour, `--normal-border` `foreground` at 30 %,
  `popup-glass` on the toast. The glass sets its own `muted-foreground`
  (`foreground` at 70 %) and `destructive` (`accent-red` with 32 %
  `foreground`), as the theme's are made for its own grounds: over a scrim
  both keep 4.5:1 at rest, also with coloured content behind; only red text
  over solid black in light mode falls to 4:1 (`test/glass.test.mjs`). Its
  `accent` is `foreground` at 12 %, twice its `muted`, so a pressed toggle
  differs from a hovered one there, too. In light mode its `warning` is the
  theme's with 15 % `foreground`: 4.8:1 over a scrim and a white page, where
  the theme's own had 3.8:1; over a scrim with black or a strong colour behind
  it, it falls to 3.1 to 4.2:1. Its `secondary` is `foreground` at 12 %: the
  theme's stood out from it by 1.06:1 (light, over a scrim) and 1.04:1 (dark),
  so the button looked like `ghost`; now it is 1.3:1 and 1.4:1.
- `AlertDialogContent`: corners 10px (`rounded-lg`).
- `AlertDialogContent`: at most the window's height less 1.5rem, scrolling
  inside itself. On a phone on its side the buttons of a long question lay
  outside the window. `AlertDialogFooter`: buttons that do not fit side by side
  stand one above the other, or the scrolling would cut the first one off.
- `DialogContent`: corners 10px, centred from `compact:` on, at most 28rem. Below
  `compact:` it falls back to a sheet from the bottom edge, full width,
  scrolling inside itself; apps never show it there (phones get a drawer,
  `ResponsiveDialog`). `DialogFooter` stacks below `compact:` (main button
  on top, the one of `showCloseButton` at the bottom) and is a row from there. `DialogHeader` carries `pr-10` for the
  close button.
- `DialogContent`, `DialogFooter` and `SheetContent` take `closeLabel`, the
  close button's name in the app's language.
- `PopoverContent` passes `anchor` on to Base UI's `Positioner`, for a popover
  that opens somewhere else than at its trigger.
- `SheetContent`: free corners 10px (`rounded-*-lg`). The sheet and its scrim
  560 ms in, 400 ms out, `ease-[cubic-bezier(0.2,0,0,1)]`.
- `SheetHeader`: 3.5rem on the right while the sheet shows its close button
  (`SheetContent` sets `--sheet-header-end`), or a long title ran under it. An
  app's own padding replaces it.
- `Drawer`: free corners 10px, 560 ms in on its own easing (a swipe's close
  keeps its own speed), `popup-glass` with its bleed in the same colour.
  `DrawerContent` wraps its viewport in Base UI's
  `Drawer.VirtualKeyboardProvider` (`@base-ui/react` 1.9 or later): a
  drawer from the bottom stands on `--drawer-keyboard-inset`, above the
  on-screen keyboard, which covers the page rather than resizing it
  (`interactive-widget=resizes-visual`), also for a field focused as it
  opens.
- `DropdownMenuContent`, `TooltipContent`, `PopoverContent`, `SelectContent`
  and the centred dialogs: 200 ms. `DialogContent` and its scrim below
  `compact:` 400 ms; on every step both keep their last frame
  (`data-closed:fill-mode-forwards`), or the scrim springs back for a frame
  before it goes.
- `SelectContent`, `DropdownMenuContent` and `PopoverContent`: the portal is
  `absolute inset-x-0 top-0 z-50`. The layer Base UI puts under a modal popup
  has no `z-index` and lay below a dialog's scrim, so a press outside the list
  closed the dialog, too. At the top, not `relative`: there the popup lay below
  the page until it was placed, and its first focus scrolled the app away.
- `DialogContent` and `AlertDialogContent`: the same portal, or a press outside a
  dialog over another one landed on the lower one's scrim and closed neither.
- `DialogContent` and `AlertDialogContent`: `grid-cols-[minmax(0,1fr)]`. Content wider
  than the dialog, a select with a long value too, took the title and the
  buttons along out of it.
- `SelectContent`: `data-[side=none]:[--available-height:none]`. A list that
  lies over its trigger gets its height from Base UI, which counts on the
  whole window; the space beside the trigger as its limit hid the selected
  item under the scroll arrow. An app's own `max-h-*` still applies. No
  `animate-none`: the list fades and grows like the other popups, also over
  its trigger.
- `SelectItem`: a long entry wraps, beside the check mark (shadcn's
  `shrink-0 whitespace-nowrap` ran under it and out of the list). It has the
  whole window for that: `SelectContent` is as wide as its longest entry
  (`w-max max-w-(--available-width)`), never narrower than its trigger. At the
  trigger's own width even the chosen entry, which fits there, broke.
  `SelectTrigger`: a value of text only ends in an ellipsis; one with
  elements in it needs `truncate` on its own text.
- `DropdownMenuContent`: as wide as its longest row
  (`w-max max-w-(--available-width)`), never narrower than its trigger. At
  the trigger's own width a menu on an icon button cut its shortcuts off. An
  app's own `min-w-*` replaces the trigger's width, as in `SelectContent`.
- `DropdownMenu`'s rows and label: `data-inset={inset || undefined}`, so
  `inset={false}` does not indent (`data-inset:` asks only whether the
  attribute is there).
- `DropdownMenuContent`, `DropdownMenuSubContent`, `PopoverContent` and
  `SelectContent`: `transition-none`. `duration-200` is meant for the animation, but also gave
  `max-height` and `transform-origin` a transition, which Base UI's
  positioning restarted again and again on short screens; the popup stays in
  the document until its transitions end.
  `DialogContent` and `AlertDialogContent`, too: a turned iPad shrank a long
  dialog slowly, and a popover in it was placed by the old height.
- `TabsList` (default variant): one indicator span glides to the tab picked
  (when only the layout or the order of the tabs changes, it is in place at
  once, or it would stick out of a list that got narrower); the active tab
  has no fill, border or shadow of its own. In a vertical list it takes
  the tab's height and place too. Measured by the list itself: Base UI's
  `Tabs.Indicator` cost 3 KB gzip of the first load. Tabs added later are
  watched for their size like the first ones. An app's own `ref` on
  the list works beside the list's.
- `Tabs` and `ToggleGroup` pass `orientation` on to Base UI, not only to the
  styles: vertical ones move with the up and down keys.
- `Toggle` and `ToggleGroupItem`: `accent` when pressed instead of `muted`,
  which stays the hover of one that is not.
- `TabsList` and `TabsTrigger` read their own orientation
  (`not-data-vertical:`), not that of a group around them
  (`group-data-horizontal/tabs:`): tabs may lie in others that run the other
  way. `not-` and not `data-horizontal:`, which would win over an app's
  `sm:h-*`.
- `ToggleGroup`: an app's `style` is added to the one with `--gap`, instead
  of replacing it.
- `SelectContent` gives its `aria-label` to the list inside: Base UI's popup
  around it is only presentational.
- `Calendar`: no `bg-background` of its own (nor its exceptions for card and
  popover), it shows what it stands on: in a dialog, sheet or drawer it was
  an opaque square on the glass. Its marks for today and a range are `muted`: on
  a `muted` ground give it `bg-background`, or they do not show.
- `CalendarDayButton`: its `ref` is on the button. shadcn's Base UI version
  makes the ref and never attaches it (its Radix version does), so the arrow
  keys moved react-day-picker's day but not the focus, and Enter picked the
  day the focus had stayed on.
- `Calendar`: its components are defined once (`calendarComponents`), not in
  the render, where every render of the app built the calendar anew and the
  focus was lost. `DayButton` reads the locale from `useDayPicker`.
  The day's cell keeps its rounding when today is selected (`today` and
  `range_middle` without `rounded-none`), and a range of one day has no
  `after` strip: grey corners showed behind the day.
- `CalendarDayButton`: in dark mode a chosen day and a range keep their
  colours under the pointer (`dark:data-[…]:hover:`); the ghost button's
  `dark:hover:bg-muted/50` won over them.
- `Calendar`: without a `locale` the months in the dropdown are English like
  the rest (react-day-picker's default), not in the browser's language.
- `Checkbox`: a minus for `indeterminate`, read from Base UI's state, which
  also knows a `CheckboxGroup`'s `parent`. The unticked box's border is
  `foreground/50` instead of `border-input` (also in the `group-has` rule for
  a field's label), `foreground` while it has the focus instead of
  `border-ring`, and `destructive` in full when invalid in dark mode too (no
  `dark:aria-invalid:border-destructive/50`): the border is all there is to
  see of an empty box, and at 1.3:1 it was not seen. Against `background`,
  `card` and `popup-glass` over a page, scrim included, it is 3.5:1 or more
  in light mode and 5:1 in dark mode; over solid black behind the glass
  still 3.1:1 (WCAG 1.4.11 asks for 3:1).
- `Checkbox` and the `Label` right after it: dimmed by `data-disabled:` and by
  the disabled `input` Base UI puts between the two. Base UI renders a `span`,
  which `disabled:` and `peer-disabled:` never match; `peer-data-disabled:`
  dimmed every later label in the same element, too.
- `FieldError`: errors without a message do not count. Next to another one
  they made an empty alert, or a list of a single point.
- `FieldSeparator` with a text: a line on each side of it instead of one
  behind it, covered by `bg-background`: on the glass that was an opaque box.
  The row grows with a text that wraps, which lay on the next field; `min-h-0`
  lets it be lower than 20px. A text that renders nothing leaves no gap
  between the lines (`empty:hidden`).
- `Input`: date and time fields without their native appearance (and
  WebKit's `::-webkit-date-and-time-value` without margin, minimum width,
  centring). WebKit's own minimum size ignored the field's width and height,
  so two time fields side by side ran into each other and out of a dialog
  on an iPad (found in zeiteisen, 2026-12-10).
- `Input` and `Textarea`: 16px on a phone on its side, too
  (`short:pointer-coarse:text-base`), which is wider than `md:`.
- `sonner`: `theme="system"`, no `next-themes`; `font-sans!`, or Sonner's own
  unlayered system font would win over Geist.
- Three type sizes, 12, 14 and 16px (`DESIGN.md`, "Type"): the titles of
  `Dialog`, `AlertDialog`, `Sheet`, `Drawer`, `Popover` and `Empty`
  `text-base`, the calendar's weekdays and week numbers `text-xs`, a toast
  `text-sm!` with its description `text-xs!` (Sonner's own unlayered 13px
  would win).

## A component the design does not have

Add it with `npx shadcn@latest add <name>` and put the hand-edits above in.
Where the shadcn registry cannot be reached (sandboxed environments such as
Claude Code on the web answer HTTP 403), rebuild it from
[shadcn-ui/ui](https://github.com/shadcn-ui/ui) the way the registry does:
take `apps/v4/registry/bases/base/ui/<name>.tsx`, replace every class
`cn-…` by its `@apply` list from `apps/v4/registry/styles/style-vega.css`
and `IconPlaceholder` by the lucide icon named. When a second app needs the
same component, it belongs here.
