# The design for Solid

The components in `src/`, on [Solid UI](https://solid-ui.com) (style Vega) and
[UI SDK](https://ui-sdk.dev). What they do on which screen is in
[`DESIGN.md`](../DESIGN.md#app-shell); all of them in use:
[`demo/scenes/`](demo/scenes/), each opened with `?scene=<name>`, without it the
app shell and its popups ([`demo.tsx`](demo/scenes/demo.tsx)). The controls are
in [`look-kit.tsx`](demo/scenes/look-kit.tsx).

## In an app

Start from the one of Solid's
[templates](https://github.com/solidjs/templates) (`solid-v2`) that fits, keep
its layout and scripts, and follow [Solid's
documentation](https://v2.solidjs.com). It stays in client mode, without
`ssr: true`: the components need a browser. A server may stand beside it.

The copies need three things the templates do not bring:

- `"paths": { "~/*": ["./src/*"] }` under `compilerOptions` in `tsconfig.json`.
- In `vite.config.ts`:

  ```ts
  resolve: { tsconfigPaths: true },
  // Else it is there twice in `vite dev`, and the components throw.
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
  // The oldest browser. Else the glass of the popups is only see-through there.
  build: { cssTarget: "safari17.4" },
  ```

- `src/lib/utils.ts`, a copy of [`src/lib/utils.ts`](src/lib/utils.ts), with
  `clsx` and `tailwind-merge` installed.

What the templates leave open:

| Where in `src/`                                                      | What                                                                                         |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `components/<part>/`                                                 | one part of the app and what only it needs. A part others use, too, gets everything by props |
| `state/`                                                             | state several parts share: a `create…()` for each subject, handed on by a context            |
| `lib/`                                                               | logic in plain TypeScript, without Solid                                                     |
| `lib/texts/`                                                         | the interface texts in `de.ts` and `en.ts`, for `@solid-primitives/i18n`                     |
| `components/ui/`, `components/ohmtools/`, `lib/ohmtools/`, `styles/` | the design's copies, never edited in an app                                                  |

- A popup, a panel or the settings are no route: they lie over a page, and the
  components see to the browser's back.
- First what Solid has itself, then Solid Primitives and UI SDK, then code of
  our own. Betas are pinned exactly.
- [Bun](https://bun.com) installs, runs, checks types, lints and formats, with
  its defaults. Vite builds, Vitest and Playwright test: write `bun run test`
  and `bun run build`, `bun test` and `bun build` are Bun's own commands.
- Signals at module level only without a server: there all visitors share a
  module.

What an app sees to itself:

- In the `<head>`, as in [`demo/Document.tsx`](demo/Document.tsx): `/dark.js`
  before the first paint (copy [`public/dark.js`](public/dark.js) into the app's
  `public/`), a `theme-color` for each scheme and a viewport with
  `viewport-fit=cover, interactive-widget=resizes-visual`.
- `followColorScheme()` once at the start, likewise `catchOffer()`
  (`installing.ts`) where it can be installed. Its root component then calls
  `createOffline(<address of the service worker>, { text })` (`updates.ts`). The
  language is `createLanguage(<storage key>)` (`language.ts`), and
  `document.documentElement.lang` follows it.
- Its server sends neither `Cross-Origin-Opener-Policy` nor
  `Cross-Origin-Embedder-Policy`: WebKit starts two more processes for them
  before the first picture.
- `main` reaches both edges of the window: on a phone turned sideways its content
  keeps clear of the camera with `env(safe-area-inset-left)` and `-right`.
- A region that scrolls is `relative`; else hidden text in it makes the document
  taller, and the page scrolls.
- A swipe reads touch events, not pointer events: iOS cancels those as soon as
  it takes the movement for scrolling.
- No text stands right in an element with `contents`: Firefox sends no touch
  events for it.
- A moving picture stays smooth if what changes with every frame is read only
  where it is drawn. Text and what screen readers hear follow about ten times a
  second, and what stands still lies on a canvas of its own.

## How the components are built

**Every element is built once, stays where it is in the document and only
changes how it looks and what it says about itself** (role, name, `inert`). A
panel is one element that is a column, a sheet or a page. Text, focus and scroll
positions then survive a turned phone by themselves. Code that moves a node or
restores a scroll position is a sign that the layout is wrong.

From bottom to top:

1. **The shell** (`app-shell.tsx`), a grid as high as the window. The views are
   one of its cells: in the header, in a row below it or at the bottom.
2. **Covers** (`cover.tsx`): a panel's sheet or page, the settings, an app's own
   `Page`. The shell knows which is on top; everything below is `inert`.
3. **Popups** (`popup-*.tsx`), in the browser's top layer and in
   `document.body`: in a covered part of the shell they would be `inert`, too.
4. **Toasts**, beside the shell for the same reason.

Going back (Esc, the browser, a swipe) closes what was opened last; for the
browser each is a level (`level.ts`) of `page-history.ts`. The top one holds the
focus: lost to nothing, it goes to what was used last in there (`last-used.ts`).

**Late code:** what only a press shows is in `*-parts.tsx` and loads after the
first paint (`late.ts`). The button stands from the start, and a press before
that counts. A light file puts the late part in a `LatePlace` and imports from
`*-parts` or UI SDK's popups only with `import type`. What does not load is
asked for again until it is there. A part that fails although the server answers
(`lost`) may come only with the page loaded anew: `createOffline` offers that.

**Not used:** UI SDK's `presentation` and Solid UI's `Drawer` do not follow a
turned phone; `styles/popup.css` holds both looks instead. `@solidjs/router`:
the address belongs to the app.

**Hand-edits:** `src/components/ui/` comes from `bunx solidui-cli@latest add`,
preset `bIkeymG`. Compare a new version with ours: every difference is a
hand-edit, among them the three type sizes, corners of 10px, the design's
durations, frosted glass, long words that break, no `tw-animate-css` and no
unused props or classes.

## Tests

A thing is tested on the lowest level that can show it, a new rule gets its test
first, and any warning on the console fails a test: Solid's own diagnostics come
that way.

| Level               | For                                                                                                   |
| ------------------- | ----------------------------------------------------------------------------------------------------- |
| `src/**/*.test.ts`  | logic                                                                                                 |
| `src/**/*.test.tsx` | components, in Chromium, WebKit and Firefox; `toStayWithinRerunBudget` holds how often one runs again |
| `e2e/*.spec.ts`     | the whole demo and `demo/scenes/` (`?scene=<name>`)                                                   |

**A browser test's name says where it runs**, here as in the apps, so that
nothing is tested twice that cannot differ:

| File                    | Runs                                                                                                          |
| ----------------------- | ------------------------------------------------------------------------------------------------------------- |
| `<area>.once.spec.ts`   | once, in Chromium: texts, names, values, colours, axe, all that neither a browser nor a screen changes        |
| `<area>.spec.ts`        | in Chromium, WebKit and Firefox on every screen, but `popup…` not on `compact`: there `popup.compact.spec.ts` |
| `<area>.<step>.spec.ts` | in all three on one screen (here `narrow`, `compact`, `wide`)                                                 |

What pointer, touch, keyboard, focus, scrolling, layout, history or drawing
decide belongs in all three; in doubt, too. A single test for fewer screens says
so with `test.skip` and the reason.

`look-pictures.once.spec.ts` compares pictures and does not run in the CI:
another machine draws fonts differently. After a wanted change run
`bun run test:e2e look-pictures --update-snapshots` and look at each file.

Only a real device shows the swipe and the on-screen keyboard of an iPhone,
frosted glass in Safari, Android's back button and an installed iOS app.
