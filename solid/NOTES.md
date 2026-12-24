# How the Solid version is built

What an app sees is in [`../specs/app-shell.md`](../specs/app-shell.md) and `../DESIGN.md`. Here stands what
holds for more than one file of `solid/`; a remark on one place is the comment there.

## Names

The specification names things as in React. In Solid:

| React                                          | Solid                                                                      |
| ---------------------------------------------- | -------------------------------------------------------------------------- |
| `<Popup kind="menu">` and the other kinds      | `PopupMenu`, `PopupSelect`, `PopupPopover`, `PopupDialog`, `PopupQuestion` |
| `usePanels()`, `useArea()`                     | `createPanels()`, `createArea()`                                           |
| `ThemeProvider`                                | `followColorScheme()`, once at the start                                   |
| `keepFieldsAboveKeyboard()`, called by the app | in `AppShell`                                                              |

## The one idea

**Every element is built once, stays where it is in the document and only changes how it looks and what it
says about itself** (role, name, `inert`). A panel is one element that is a column, a sheet or a page; a
popup is one that is a drawer or stands at its button. Text, focus, selection, scroll positions and state
then survive a turned phone by themselves. Code that moves a node, carries content over or restores a
scroll position is a sign that the layout is wrong.

## Layers, bottom to top

1. **The shell** (`app-shell.tsx`): one grid, as high as the window. The views are one of its cells: in
   the header, in a row below it or at the bottom.
2. **Covers** (`cover.tsx`): a panel's sheet or page, the settings, an app's own `Page`. They stand in the
   shell, stacked in the order of opening. The shell knows which is on top (`shell-context.ts`), and
   everything below it is `inert`.
3. **Popups** (`popup-*.tsx`), in the browser's top layer. Their elements stand in `document.body`: `inert`
   on a covered part of the shell goes through to a `popover`, which would be seen but dead.
4. **Toasts**, beside the shell for the same reason, usable over a modal popup.

Going back (Esc, the browser, a swipe) closes the top one: each open thing is a level (`level.ts`) of
`page-history.ts`.

The top one holds the focus: wherever that is lost to nothing, `last-used.ts` gives it to what was used last
in there. A component says only what has it first and what it goes back to.

## Libraries

- [Solid UI](https://solid-ui.com) in the style Vega on [UI SDK](https://ui-sdk.dev), both young: `@ui-sdk/*` is pinned
  exactly. Raise it on purpose and run all tests; Solid UI's CLI turns the pin into a range and may bring
  an older beta along.
- Solid Primitives for media queries, listeners, measuring and storage. `@solidjs/router` does not fit:
  the address belongs to the app, and a popup or a panel over a page is no route.
- UI SDK's `presentation` (drawer or popover) and Solid UI's `Drawer` are not used: the choice is made at
  opening and does not follow a turned phone. `styles/popup.css` holds both looks instead, `swipe.ts` the
  swipe.

## Hand-edits to Solid UI's components

`src/components/ui/` comes from `npx solidui-cli@latest add <name>` (preset `bIkeymG` in `components.json`,
which is Vega). To take over a new version compare it with ours; every difference in more than formatting
is a hand-edit. In several of them:

- No uppercase text, the three type sizes, corners of surfaces 10px, the design's durations and easing.
- Popups are frosted glass (`popup-glass`), the scrim only darkens. Where a popup is and how it moves says
  `styles/popup.css`, not the component.
- Props that nobody uses are left out.

## Tests

- `npm test`: units and components, in Chromium and WebKit. Any console output fails a test, so Solid's
  diagnostics are errors; `toStayWithinRerunBudget` holds how often a component may run again.
- `npm run test:e2e`: the whole demo and the scenes in `demo/scenes/` (`?scene=<name>`) in both browsers on
  a phone, a tablet and a desktop. A new rule gets a test here first.
- `look-pictures.spec.ts` compares pictures, on the machine that made them only. After a wanted change:
  `npm run test:e2e -- look-pictures --update-snapshots`, then look at each file.

Only a real device shows: the swipe and the on-screen keyboard on an iPhone, frosted glass in Safari
(Playwright's WebKit draws none on Linux), Android's back button, the swipe back, an installed iOS app.
