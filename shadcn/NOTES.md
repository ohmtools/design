# How the React version is built

What an app sees is in [`../specs/app-shell.md`](../specs/app-shell.md) and
`../DESIGN.md`. Here stands what holds for more than one file of `shadcn/`; a
remark on one place is the comment there.

## Demo and tests

- `demo/` runs the components as an app does: `bun run copies` puts them there
  with `ohmtools-design add` (git ignores the copies), the React Compiler
  compiles them. `bun dev` to look, `bun run test:e2e` for what
  `../specs/app-shell.md` says about each step. A new element group goes into
  its `src/App.tsx`.
- The logic in `src/lib/ohmtools/` is tested in its folder `test/`, by
  `bun run test` at the root.

## Hand-edits to shadcn's components

`src/components/ui/` is what shadcn generates, with hand-edits that are part of
the design. The reason for each is the comment at it; here stands how to
regenerate a component and what holds for several.

### Regenerating

Take shadcn's version (`npx shadcn@latest add <name>`), compare it with ours and
put back in what ours has different, the comments included. Apart from
formatting and what shadcn has changed since, every difference is a hand-edit
(compared on 2026-12-24).

Where the shadcn registry cannot be reached (sandboxed environments such as
Claude Code on the web answer HTTP 403), rebuild its version from
[shadcn-ui/ui](https://github.com/shadcn-ui/ui) the way the registry does: take
`apps/v4/registry/bases/base/ui/<name>.tsx`, replace every class `cn-…` by its
`@apply` list from `apps/v4/registry/styles/style-vega.css` and
`IconPlaceholder` by the lucide icon named.

A component the design does not have comes the same way, with the edits below.
When a second app needs it, it belongs here.

### In several components

- No `uppercase`, and no `tracking-wider` / `tracking-widest`, which went with
  it.
- Type in the three sizes, corners of surfaces 10px instead of 14px
  (`DESIGN.md`, "Type", "Shape"), durations and easing of `specs/app-shell.md`,
  "Motion".
- Popups are frosted glass (user decision: a popover stood out too little from a
  black ground): `popup-glass` instead of `bg-popover`, shadcn's shadow and the
  `before:` blur layer of its menus and lists, with the edge
  `ring-foreground/30`, on sheets and drawers `border-foreground/30`. Not the
  tooltip.
- The overlays of `Dialog`, `AlertDialog`, `Sheet` and `Drawer` darken and do
  not blur. In the content of a sheet or a dialog the scrim is clear, one is
  enough, but it is there: a press beside the popup is its own (`useScrim`,
  `lib/ohmtools/scrim.ts`).
- The portals of `SelectContent`, `DropdownMenuContent`, `PopoverContent`,
  `DialogContent` and `AlertDialogContent` are `absolute inset-x-0 top-0 z-50`.
  The layer Base UI puts under a modal popup has no `z-index`: below another
  dialog's scrim, a press outside a list closed the dialog, too, and one outside
  a dialog over another closed neither. At the top, not `relative`: there the
  popup lay below the page until it was placed, and its first focus scrolled the
  app away.
- `transition-none` on the same five and `DropdownMenuSubContent`:
  `duration-200` is meant for the animation, but also gave `max-height` and
  `transform-origin` a transition. Base UI's positioning restarted it again and
  again on short screens, and the popup stays in the document until it ends; a
  turned iPad shrank a long dialog slowly, and a popover in it was placed by the
  old height.
- `DialogContent` and `AlertDialogContent`: `grid-cols-[minmax(0,1fr)]`, or
  content wider than the dialog, such as a select with a long value, takes the
  title and the buttons along out of it.
