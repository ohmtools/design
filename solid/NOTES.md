# How the Solid version is built

What an app sees is in [`../specs/app-shell.md`](../specs/app-shell.md) and
`../DESIGN.md`. Here stands what holds for more than one file of `solid/`; a
remark on one place is the comment there.

This is a rewrite, not a translation (user decision, 2026-12-24): agents
described what the React version does, others wrote it from that description
without seeing the code. What an app sees is the same.

## Names

The specification names things as in React. In Solid:

| React                                                      | Solid                                                                                                        |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `<Popup kind="menu">` and the other kinds                  | `PopupMenu`, `PopupSelect`, `PopupPopover`, `PopupDialog`, `PopupQuestion`                                   |
| `<PopupItem checked>`                                      | `PopupChoice` with a `PopupOption` for each                                                                  |
| `trigger={<Button>…</Button>}`                             | `trigger={(trigger) => <Button {...trigger}>…</Button>}`                                                     |
| `usePanels({ initial, max })`                              | `createPanels({ open, atMost })`; `panel(key)` and `button(key)` give the props of a panel and of its button |
| `useArea()`, `showSection(key)`                            | `createArea()`, `show(key)`; `area` gives the props of the `Area`                                            |
| `motion: false`                                            | `still: true`                                                                                                |
| `usePage()`, `useOpening()` and `Page` in the shell's slot | `<Page open={…}>` alone                                                                                      |
| `useBack()`                                                | `createLevel()` with `createOpening()`                                                                       |
| `useStep()`                                                | `createStep()`, in event handlers `currentStep()`                                                            |
| `closeLabel`, `backLabel`, `toasterLabel` …                | `locale` of `AppShell` (`words.ts`)                                                                          |
| `ThemeProvider`                                            | `followColorScheme()`, once at the start                                                                     |
| `keepFieldsAboveKeyboard()`, called by the app             | in `AppShell`                                                                                                |

## The one idea

**Every element is built once, stays where it is in the document and only
changes how it looks and what it says about itself** (role, name, `inert`). A
panel is one element that is a column, a sheet or a page; a popup is one that is
a drawer or stands at its button. Text, focus, selection, scroll positions and
state then survive a turned phone by themselves. Code that moves a node, carries
content over or restores a scroll position is a sign that the layout is wrong.

## Layers, bottom to top

1. **The shell** (`app-shell.tsx`): one grid, as high as the window. The views
   are one of its cells: in the header, in a row below it or at the bottom.
2. **Covers** (`cover.tsx`): a panel's sheet or page, the settings, an app's own
   `Page`. They stand in the shell, stacked in the order of opening. The shell
   knows which is on top (`shell-context.ts`), and everything below it is
   `inert`.
3. **Popups** (`popup-*.tsx`), in the browser's top layer. Their elements stand
   in `document.body`: `inert` on a covered part of the shell goes through to a
   `popover`, which would be seen but dead. Only an editor's (`page-editor.tsx`)
   stays in the page, whose part it is where it fits. Every kind puts a
   `PopupPlace` and a `PopupFrame` (`popup-frame.tsx`) around what it shows.
4. **Toasts**, beside the shell for the same reason, usable over a modal popup:
   on phones they stand above the drawer, and F6 leads to them and back.

Going back (Esc, the browser, a swipe) closes what was opened last, popups
before covers. For the browser's back each is a level (`level.ts`) of
`page-history.ts`, which says only what kind it is and whether it fills the
screen.

The top one holds the focus: wherever that is lost to nothing, `followFocus` in
`last-used.ts` gives it to what was used last in there. That is the one rule; a
component says only what has the focus first and what it goes back to.

What comes and goes as a whole in the shell carries `data-surface`: the second
half of a double press counts only on the surface the first one was on
(`double-press.ts`).

## Late code

What only a press or a pointer shows is not in an app's first code: its
components are a light file, which `add` is given and which draws the button,
and `*-parts.tsx` (`page-editor-sheet.ts`, `icon-button-tip.tsx`), asked for by
`late()` after the first picture. UI SDK's own button for it stays unused: it
makes the attributes and the handlers, and the button that already stands takes
them over (`popup-trigger.ts`). Solid's `lazy` does not fit, it would keep the
button back as well.

- An import of `*-parts` or of UI SDK's popups from a light file brings the code
  back into the start. For types only: `import type`.
- The tests wait for all late code (`test/setup.ts`); what holds before it is in
  `late.test.tsx`.

`shell-frame.tsx` is what the eye sees of the shell, for `AppShell` and for
`ShellPicture`, which Solid draws on the server: nothing in it may need the
browser. How apps use it is in [`APPS.md`](APPS.md#the-first-picture).

## Libraries

- [Solid UI](https://solid-ui.com) in the style Vega on
  [UI SDK](https://ui-sdk.dev), both young: `@ui-sdk/*` is pinned exactly. Raise
  it on purpose and run all tests; Solid UI's CLI turns the pin into a range and
  may bring an older beta along.
- Solid Primitives for media queries, listeners and measuring, UI SDK's
  `createLocalStorage` for what the device remembers. `@solidjs/router` does not
  fit: the address belongs to the app, and a popup or a panel over a page is no
  route.
- UI SDK's `presentation` (drawer or popover) and Solid UI's `Drawer` are not
  used: the choice is made at opening and does not follow a turned phone.
  `styles/popup.css` holds both looks instead, `swipe.ts` the swipe.

## Hand-edits to Solid UI's components

`src/components/ui/` comes from `bunx solidui-cli@latest add <name>` (preset
`bIkeymG` in `components.json`, which is Vega). To take over a new version
compare it with ours; every difference in more than formatting is a hand-edit.
In several of them:

- No uppercase text, the three type sizes, corners of surfaces 10px, the
  design's durations and easing.
- Popups are frosted glass (`popup-glass`), the scrim only darkens. Where a
  popup is and how it moves says `styles/popup.css`, not the component.
- Long words break, and no control is squashed where its column scrolls
  (`height.test.tsx`).
- Props that nobody uses are left out.

## Tests

- `bun run test`: units and components, in Chromium and WebKit. Any warning on
  the console fails a test, so Solid's diagnostics are errors;
  `toStayWithinRerunBudget` holds how often a component may run again. Take
  `captureArtifact` from `test/capture.ts`: it counts runs, not milliseconds,
  which a busy machine changes.
- `bun run test:e2e`: the whole demo and the scenes in `demo/scenes/`
  (`?scene=<name>`) in both browsers on a phone, a tablet and a desktop. A new
  rule gets a test here first.
- `look-pictures.spec.ts` compares pictures with those beside it, not in CI:
  another machine draws fonts a little differently. After a wanted change:
  `bun run test:e2e look-pictures --update-snapshots`, then look at each file.

Only a real device shows: the swipe and the on-screen keyboard on an iPhone,
frosted glass in Safari (Playwright's WebKit draws none on Linux), Android's
back button, the swipe back, an installed iOS app.
