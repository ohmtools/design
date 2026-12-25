<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo/banner-dark.en.png">
  <img src="assets/logo/banner-light.en.png" alt="OhmTools: the shared design of all tools">
</picture>

Deutsche Fassung: [README.md](README.md)

# OhmTools Design

> **Note:** Most of this project was generated with AI: code, configuration
> and documentation were written with
> [Claude Code](https://claude.com/claude-code).

What OhmTools apps, web pages and documents have in common, and nothing
else: this repository prescribes only the bare minimum. Fixed are

- the colour scheme: shadcn's colours on white and OLED black grounds, a
  neutral `primary` and red `accent-red` as the brand colour,
- how the interface of web apps behaves: three steps from phone to desktop, the
  same element for the same job (drawer, popup, panel, toast …), as shared
  components for React and for Solid,
- no uppercase text, no sharp corners, the logo and the accessibility baseline.

The three type sizes (12, 14 and 16px), the spacing, the radii (6, 8 and 10px)
and the motion of the shared components are adopted by other projects where they
can. Everything else belongs to each design and, if it is written down, is
written down in the project itself.

## Structure

The components exist twice, for React and for Solid. Both look and behave the
same. Each version has a demo of its own: a small app with all the elements, to
look at while developing and for the browser tests. Neither ends up in another
project.

| Rules and values | |
| --- | --- |
| [`DESIGN.md`](DESIGN.md) | The rules, and all colours as a table |
| [`CONVENTIONS.md`](CONVENTIONS.md) | Language of documents and code, how to use comments |
| [`specs/`](specs/) | What is too long for `DESIGN.md`: the app shell in detail, measurements and files for icons |
| [`tokens/`](tokens/) | Source of all values ([DTCG](https://www.designtokens.org) JSON) |

| What other projects take over | |
| --- | --- |
| [`shadcn/`](shadcn/) | The React version, built on shadcn/ui (`base-vega`): under `src/` the components and `styles/ohmtools.css`, all of the design's CSS, with `components.json` and the template `index.css`. How the components are built: [`NOTES.md`](shadcn/NOTES.md) |
| [`solid/`](solid/) | The Solid version, built on [Solid UI](https://solid-ui.com): likewise `src/`, `components.json` and the template `App.css`. How Solid apps are set up: [`APPS.md`](solid/APPS.md), how the components are built: [`NOTES.md`](solid/NOTES.md) |
| [`dist/`](dist/) | `tokens.css` (CSS variables for pages without the components) and `ohmtools-colors.sty` (the colours for LaTeX) |
| [`assets/`](assets/) | The logo (icon, favicon, mark, wordmark, avatar, social preview, banner) and the template for app icons |
| [`cli/`](cli/) | The command `ohmtools-design` with `list`, `add` and `check`, see below. `bun run build`, which writes the generated files, is here, too. |

| For work on the design | |
| --- | --- |
| [`shadcn/demo/`](shadcn/demo/) | The demo of the React version with its browser tests (`e2e/`). A project of its own that takes the components with `add`, as any app does; git ignores these copies. |
| [`solid/demo/`](solid/demo/) | The demo of the Solid version. It takes the components straight from `solid/src/`. |
| [`solid/e2e/`](solid/e2e/) | The browser tests of the Solid version. All other tests stand beside what they test. |
| [`CLAUDE.md`](CLAUDE.md) | Rules and decisions for the work on this repository |

## Usage

### React app (shadcn/ui, Tailwind v4)

1. Set up the project with shadcn's [Vite guide](https://ui.shadcn.com/docs/installation/vite),
   then replace `components.json` with
   [`shadcn/components.json`](shadcn/components.json) and `src/index.css`
   with [`shadcn/index.css`](shadcn/index.css), and fetch the stylesheet:
   `npx --yes --allow-git=root github:ohmtools/design add ohmtools`. The
   app's own CSS goes below the import in `src/index.css`. The components need
   React 19.2 or later (`useEffectEvent`).
2. Build the interface from the element groups (DESIGN.md, "Which group"):
   `AppShell` on the outside, with `Views`, `PageEditor`, `Panel`, `Area`,
   `Expand`, `Popup` and `toast()` inside; `usePanels()` and `useArea()` from
   `lib/ohmtools/open-state.ts` hold the state of `Panel` and `Area`.

   ```sh
   npx --yes --allow-git=root github:ohmtools/design list              # what is available
   npx --yes --allow-git=root github:ohmtools/design add app-shell views panel area open-state popup keyboard
   ```

   Call `keepFieldsAboveKeyboard()` from `lib/ohmtools/keyboard.ts` once at
   startup (`main.tsx`): it lifts the page while the on-screen keyboard covers
   the field being typed in.

   `add` copies the components and everything they import into `src/` and
   names the npm packages that are still missing. A file of the app's own
   stays, unless you pass `--force`. The copies name their source in the first
   line and are never edited in the app, not even by the formatter; a change
   is made here first, for all apps, followed by another `add`. For what is
   not available here, see [`shadcn/NOTES.md`](shadcn/NOTES.md).
3. Dark mode: `public/dark.js` and the `ThemeProvider`, see
   [`specs/app-shell.md`](specs/app-shell.md), "Light and dark".
4. Check in CI that the theme and the copies are unchanged and that the app's
   own `src/index.css` changes no value of the theme:

   ```yaml
   - run: |
       shopt -s globstar
       npx --yes --allow-git=root github:ohmtools/design check src/index.css src/styles/ohmtools.css components.json src/components/**/*.tsx src/lib/ohmtools/*.ts
   ```

### Solid app (SolidJS 2, Tailwind v4)

1. Set the project up from the one of Solid's
   [templates](https://github.com/solidjs/templates) (`solid-v2`) that fits the
   app, and keep its layout. What all apps share beyond that is in
   [`solid/APPS.md`](solid/APPS.md). Add Tailwind and the alias `~/` for `src/`
   where they are missing. Then take over
   [`solid/components.json`](solid/components.json) and
   [`solid/App.css`](solid/App.css) (as `src/App.css`) and fetch the
   stylesheet: `npx --yes --allow-git=root github:ohmtools/design add ohmtools`.
   The app brings `~/lib/utils` (`cn`).
2. Build the interface from the same groups of elements, all of them shown in
   [`solid/demo/scenes/demo.tsx`](solid/demo/scenes/demo.tsx): `AppShell`, in
   it `Views`, `PageEditor`, `Panel`, `Area`, `Expand`, `toast()` and one
   component per kind of popup (`PopupMenu`, `PopupSelect`, `PopupPopover`,
   `PopupDialog`, `PopupQuestion`), and `IconButton` for buttons that are only
   an icon. `createPanels()` and `createArea()` from
   `~/lib/ohmtools/open-state` hold the state. What the design says itself
   ("Close", "Back") is in the language `AppShell` is given as `locale`.

   ```sh
   bunx github:ohmtools/design list   # what there is; knows the app by solid-js in package.json
   bunx github:ohmtools/design add app-shell shell-picture views panel area open-state popup-menu icon-button toasts
   ```

   Install the npm packages `add` names at the end in exactly the versions
   named: UI SDK is still a beta.
3. Dark mode: a script in the `<head>` sets it before anything is drawn, as in
   [`solid/demo/Document.tsx`](solid/demo/Document.tsx), and
   `followColorScheme()` from `~/lib/ohmtools/color-scheme` is called once at
   the start. Take the `<meta>` tags from `Document.tsx`, too. For something to
   be seen before the app's code is there, `ShellPicture` draws its frame into
   `index.html`: [`solid/APPS.md`](solid/APPS.md#the-first-picture).
4. Check in CI:

   ```yaml
   - run: |
       shopt -s globstar
       bunx github:ohmtools/design check src/App.css src/styles/*.css components.json src/components/**/*.ts* src/lib/ohmtools/*.ts
   ```

### Web page without the components

Copy [`dist/tokens.css`](dist/tokens.css) into the project and use only the
CSS variables (`var(--primary)`).

### LaTeX

Copy [`dist/ohmtools-colors.sty`](dist/ohmtools-colors.sty) next to the `.tex`
file, add `\usepackage{ohmtools-colors}`, then use the names: `ohm` plus the
token in PascalCase (`accent-red` → `ohmAccentRed`). Paper is light, so these
are the light mode's values.

### Claude Code

Add this to the project's `CLAUDE.md`:

```md
## Design

What all projects share comes from [ohmtools/design](https://github.com/ohmtools/design): colours only
through its tokens (red `accent-red` as the brand colour), in web apps its components for everything that
opens, closes and navigates, spacing, three type sizes (12, 14 and 16px), no uppercase text, no sharp
corners, the logo. The rest is decided here, in `DESIGN.md`. Do not adopt the look of other OhmTools
projects without being asked.

## Language and comments

Rules for every OhmTools repo: `CONVENTIONS.md` in ohmtools/design. In short:

- Documents for users are German first with an English version (`README.md`, `README.en.md`), changed
  in the same commit.
- Code, comments, tests and script output are English. Interface texts and names already in use outside
  the repo (storage keys, link parameters, file formats) are not affected.
- A remark about a piece of code is a comment at that code, not a line in `NOTES.md` or `CLAUDE.md`. Only
  what neither the code nor a test can say, in one or two lines.

## Working with agents

User decisions, in Ultracode, too:

- An agent solves its task, checks it itself and is done. No second agent checks it. One check of the
  whole comes at the end; what it finds becomes new tasks.
- Never give out the same work twice: sort the tasks by cause and file first.
- Look at the machine first (`nproc`, `free -g`): with a browser or a build, about one agent per core.
- Fix findings, small ones too, one commit each. "Braucht eine Entscheidung" is only for large things,
  real doubt and what breaks a rule of the user.
```

## The check

`npx --yes --allow-git=root github:ohmtools/design check <file>…`, run in
the project's root directory, exits with 1 if

- a CSS file that declares `--primary` in `:root` or `.dark` does not contain
  all theme colours, the radius and both fonts unchanged, light and dark (variables of the app's
  own are allowed; if it imports `tailwindcss`, this also covers the variants
  `compact`, `wide` and `short` and `popup-glass`),
- another CSS file, such as the `src/index.css` with the import, sets a theme
  colour, the radius or a font (also in `@theme`) to a different value in
  `:root` or `.dark`; values under a condition (`@media print`) and in other
  selectors are free,
- `components.json` uses a different style, base colour, icon library or menu
  settings,
- a file copied by `add` differs from its source here,
- a file is missing or cannot be read (the others are still checked),
- a file sets text in uppercase (`uppercase`, `text-transform`,
  `\MakeUppercase`); `--help` names the file types this covers.

Solid apps call it with `bunx github:ohmtools/design`, the rest is the same.
It checks no other style rules. For reproducible CI, pin a commit
(`github:ohmtools/design#<ref>`). npm 12 needs `--allow-git=root`, it refuses
packages from Git otherwise; older versions do not mind it.

## Changing the design

Only what all projects share belongs here; what concerns one project belongs
in that project. A change to tokens, rules or shared components is a change
for every app, and one to the components belongs in both versions. Edit
`tokens/`, `DESIGN.md` or a component in `shadcn/src/` and `solid/src/`, then in the
root directory:

```sh
bun run build   # rewrite the generated files and the table in DESIGN.md
bun fmt         # format, solid/ and shadcn/ included
bun run test    # the command and the logic of the React version
bun run check   # fails if a generated file is out of date (runs in CI)
```

Generated are `dist/`, `shadcn/index.css`, `solid/App.css` and `ohmtools.css` in
both versions. They are never edited by hand, but committed together with the
change.

To look at and check the React version:

```sh
cd shadcn/demo && bun install
bunx playwright install --only-shell chromium
bun dev
bun run build && bun run test:e2e
```

The Solid version:

```sh
cd solid && bun install
bunx playwright install --only-shell chromium && bunx playwright install webkit
bun dev
bun lint && bun run build
bun run test --run       # logic and single components (Vitest)
bun run test:e2e         # the whole demo (Playwright)
```

All it takes is [Bun](https://bun.com) 1.5 or later: it installs, checks types, lints and formats.
Write `bun run test`, not `bun test`: the latter starts Bun's own tests instead of Vitest. `list`,
`add` and `check` also run with Node 22 or later. There are dependencies only in `shadcn/demo/` and
`solid/`.

## License

BSD-3-Clause, see [LICENSE](LICENSE).
