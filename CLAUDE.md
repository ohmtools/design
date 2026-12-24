# OhmTools design — working notes

What every OhmTools repo shares. Rules: `DESIGN.md` (the look),
`CONVENTIONS.md` (language and code). Values: `tokens/`.
Detail of the shared components: `specs/`. Generated from the tokens:
`shadcn/src/styles/ohmtools.css` (with the template `shadcn/index.css`),
`dist/*` and the colour table in `DESIGN.md` (between the `tokens:`
markers). How other repos use it: `README.md`.

## Non-negotiables

- **This repo prescribes the bare minimum and nothing else** (user
  decisions, 2026-12-13). `DESIGN.md` fixes the colour scheme, the app
  shell's element groups, no uppercase text, no sharp corners and the logo.
  The three type sizes, spacing, the radii and motion are what the shared components use; other
  projects keep to them where they can. Whatever is not named belongs to each design. Designs
  made from a long rule list came out monotone; that is why the list is
  gone.
  - A decision made while working on one project belongs to that project
    (its own repo, in a `DESIGN.md` there), never to `DESIGN.md`.
  - A rule enters `DESIGN.md` only when the user asks for it for every
    project. "User decision" on one app is not that.
  - Do not turn a loose rule back into a ban ("never", "no … ever") without
    the user saying so.
- **A change here is a change for every app.** Change a token, a fixed rule
  or an output format only when the user asks, and list first what it
  changes for which repo.
- **The shared components come from zeiteisen** (its `CLAUDE.md`, "Global UI
  decisions", `src/components/NOTES.md`, `src/components/ui/NOTES.md`,
  `src/index.css`; sources: the claude.ai doc "Zeiteisen-Redesign:
  Designentscheidungen" and the "Zeiteisen Redesign" canvas), and so do the
  token values: never take a value from another repo. zeiteisen's look
  beyond them (`DESIGN.md` in zeiteisen) is its own and no rule for other
  projects.
- **Project rules live in the projects**, each in a `DESIGN.md` of its own:
  zeiteisen, faltung, the worksheet (claude-plugins) and lernhelfer-skript.
  They moved out of this repo on 2026-12-13 and are not to come back.
- Never hand-edit a generated file: edit `tokens/` (or `DESIGN.md` outside
  the table, or `scripts/outputs.mjs`), run `npm run build`, commit the
  result. CI runs `npm run check` and `npm test`.
- No npm dependencies: other repos run `bin/ohmtools-design.mjs` straight
  from git (`npx github:ohmtools/design check …`).

## Language and comments

Rules for every OhmTools repo, this one included: [`CONVENTIONS.md`](CONVENTIONS.md)
(user decision, 2026-12-21). In short:

- Documents for users (the README and the like) are German first, with an
  English second version: `README.md` and `README.en.md`, same content,
  always changed in the same commit.
- Code is English, all of it: identifiers, comments, test names, script
  output, configuration, workflows. Interface texts and names already in use
  outside the repo (storage keys, link parameters, file formats) are not
  affected.
- Comments are minimal: the code explains itself (names, types, small
  functions). That something is built in a particular way is held by a test
  whose name says why. A comment stays only where neither works (a browser
  workaround, the source of a formula, a directive), in one or two lines.

## Working with agents

User decisions (2026-12-24), for every OhmTools repo. They hold in modes that ask
for more thoroughness (Ultracode), too.

- **Nothing is checked twice.** An agent gets a task, solves it, makes sure
  itself that it is solved, and is done. No second agent checks its work.
  Once everything is together, one check of the whole follows; what it finds
  goes out as new tasks in the same way.
- **No work is given out twice.** Sort the tasks by cause and by file before
  starting agents, so that no two of them work on the same thing.
- **Only as many agents as the machine carries.** Look at its cores and memory
  first (`nproc`, `free -g`). With a browser or a build each, that is about one
  agent per core; more only slow each other down.
- **Fix first, ask later.** Small findings count, too: the result is to be robust.
  Fix them, one commit each, so that the user can take one out again. "Braucht
  eine Entscheidung" is only for larger things, for real doubt and for what goes
  against a rule the user has set.
- Known and left as it is: checks in the browser take most of the time, because
  every agent writes its own scripts for them.

## Details

- `DESIGN.md` says once, in its intro, what is fixed. Its sections do not
  label themselves "fixed" or "default", and it has no section on how to
  design or on what is left open (user decisions, 2026-12-13).
- The shared components' comments point to "App shell" in
  `specs/app-shell.md`: keep that heading. Changing a shared component, even
  a comment, makes every app copy it again.
- `ohmtools-design check` enforces what is fixed (the theme's values, the
  shadcn style settings, that copied components are unchanged) and one
  style rule: no uppercase text.
- Tokens are DTCG 2025.10 (`$type`, `$value`, `$description`). Colours are
  what zeiteisen's `src/index.css` writes: sRGB (`hex` plus matching
  `components`, checked on load) for the theme, OKLCH with shadcn's numbers
  for `chart-*`. Light and dark name the same colours in the same order,
  descriptions (and the Tailwind name where it differs, `$extensions`
  `dev.ohmtools.tailwind`: `accent-red` -> `red`) only in `light`. shadcn's
  colours end with `sidebar-ring`, the design's own follow. `base` holds
  what does not change with the mode: fonts, radius, spacing, motion.
- `shadcn/src/styles/ohmtools.css` is what `shadcn init` writes for
  `shadcn/components.json` with the design's theme, the `compact` / `wide` /
  `short` variants of the app shell, `popup-glass`, the view transitions
  and the reduced-motion rule; an app's `src/index.css` imports it
  (`shadcn/index.css`, the template) and adds its own. When shadcn
  changes its output (new variables), change the template in `scripts/outputs.mjs` and the tokens together.
- OKLCH hex values are computed (OKLCH → sRGB, clipped to the gamut), tested
  against Tailwind's published hex values (`test/tokens.test.mjs`).
- `shadcn/src/` holds the shared React components at the paths they take
  in an app (`ohmtools-design add` copies them, `check` compares a copy by
  its first-line marker, `scripts/components.mjs` derives names and
  dependencies from the imports; no manifest). They come from zeiteisen;
  `dropdown-menu` and `tooltip` (zeiteisen uses neither) are shadcn's output
  with the design's hand-edits (`shadcn/NOTES.md`). Format them with
  zeiteisen's `oxfmt` (defaults). No dependencies here, so check them in a
  throwaway app: a folder with `node_modules` linked from zeiteisen,
  `add --all`, a `src/lib/utils.ts` re-exporting `cn`, `tsc` in strict
  mode, and a demo page in Playwright at 390 × 844, 844 × 390, 834 × 1194
  and 1440 × 900. `steps.ts` must name the same queries as the variants of
  the stylesheet (a test checks it). The element groups (`app-shell`,
  `views`, `panel`, `area`, `page-editor`, `expand`, `popup`,
  `lib/ohmtools/toast`, with `lib/ohmtools/open-state` holding the open
  state of panels and areas) are the API apps use; the rest is what they
  are built from.
- `DESIGN.md`, `CONVENTIONS.md`, `specs/` and this file are in English.
