# The design for React

The components in `src/`, on [shadcn/ui](https://ui.shadcn.com) (style
`base-vega`, base colour `neutral`) and Base UI. What they do on which screen is
in [`DESIGN.md`](../DESIGN.md#app-shell); all of them in use:
[`demo/src/App.tsx`](demo/src/App.tsx). New apps use [Solid](../solid/).

## In an app

An app needs React 19.2 or later and `@/lib/utils` from `shadcn init`. It names
the group, never the element:

```tsx
const panels = usePanels({ max: 2 });
const settings = useArea();

<AppShell title="Faltung" brand={<Brand />} actions={<Buttons />}>
  <Views value={view} onValueChange={setView} items={VIEWS} label={m.views} />
  <PageEditor title={m.functions} editLabel={m.edit} summary={<Summary />}>…</PageEditor>
  <Panel open={panels.isOpen("notes")} onClose={() => panels.hide("notes")}
    title={m.notes} storageKey="faltung:width-notes">…</Panel>
  <Area state={settings} title={m.settings} sections={SECTIONS} />
  <Popup kind="menu" trigger={<Button>{m.example}</Button>} title={m.examples}>
    <PopupItem onSelect={…}>{m.rectangle}</PopupItem>
  </Popup>
</AppShell>;
```

- `public/dark.js` runs in the `<head>` before the first paint, `AppShell` keeps
  the mode in sync. The viewport has
  `viewport-fit=cover, interactive-widget=resizes-visual`.
- `keepFieldsAboveKeyboard()` is called once at the start.
- `main` reaches both edges of the window: on a phone turned sideways its content
  keeps clear of the camera with `env(safe-area-inset-left)` and `-right`.
- A region that scrolls is `relative`; else hidden text in it makes the document
  taller, and the page scrolls.
- The browser's back closes what lies over a page. A page of the app's own
  passes what its arrow does to `usePage(open, onBack)` and hands the opening it
  gets to `Page`; a drawer over a page uses `useBack(open, "popup", onCancel)`.
- A turned phone builds elements anew and takes their content along (`Kept`): a
  `gap` from `className` reaches it, a selector for direct children does not.

## Demo and tests

`demo/` takes the components as an app does: `bun run copies` puts them there,
and git ignores them. `bun dev` shows them, `bun run test:e2e` tests what they
do on each step. The logic in `src/lib/ohmtools/` is tested by `bun run test` at
the root.

## Hand-edits to shadcn's components

`src/components/ui/` is what shadcn generates, with hand-edits. To take over a
new version, get it with `npx shadcn@latest add <name>` and put back what ours
has different. The reason for a hand-edit is the comment at it; in several
components:

- No uppercase text, the three type sizes, corners of surfaces 10px, the
  design's durations and easing.
- Popups are frosted glass (`popup-glass`), not the tooltip. Overlays darken and
  do not blur; within a sheet or dialog they are clear, but there: a press
  beside the popup is its own (`useScrim`).
- The portals of `SelectContent`, `DropdownMenuContent`, `PopoverContent`,
  `DialogContent` and `AlertDialogContent` are `absolute inset-x-0 top-0 z-50`:
  Base UI's own layer has no `z-index`, and a press outside closed the wrong
  popup. Not `relative`, or the first focus scrolls the app away.
- `transition-none` on the same five and `DropdownMenuSubContent`:
  `duration-200` is meant for the animation, but also gave `max-height` and
  `transform-origin` a transition, which positioning restarted again and again.
- `DialogContent` and `AlertDialogContent` have `grid-cols-[minmax(0,1fr)]`, or
  wide content takes the title and the buttons along out of the dialog.
