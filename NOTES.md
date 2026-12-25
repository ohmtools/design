# OhmTools design — notes

## Decisions

- **The bare minimum and nothing else** (user decisions, 2026-12-13; the rules are in `CLAUDE.md`).
  Designs made from a long rule list came out monotone; that is why the list is gone. "User decision" on
  one app does not mean that the user asks for it for every project.
- **The projects' own rules** moved out of this repo into a `DESIGN.md` in each project on 2026-12-13 and
  are not to come back.
- `DESIGN.md` says once, in its intro, what is fixed. Its sections do not label themselves "fixed" or
  "default", and it has no section on how to design or on what is left open (user decisions, 2026-12-13).
- The shared components and the token values come from zeiteisen's redesign: the claude.ai doc
  "Zeiteisen-Redesign: Designentscheidungen" and the "Zeiteisen Redesign" canvas.

## Working here

- `scripts/generated.mjs` lists what `npm run build` writes; `shadcn/index.css` is part of it.
- Changing a shared component, even a comment, makes every app copy it again.
- Comments in the shared components point to "App shell" and "Back" in `specs/app-shell.md`: keep these
  headings.
- `shadcn/demo/` runs the React components as an app does: `npm run copies` puts them there with
  `ohmtools-design add` (git ignores the copies), the React Compiler compiles them. `npm run dev` to look,
  `npm run test:e2e` for what `specs/app-shell.md` says about each step. A new element group goes into its
  `src/App.tsx`.
- Format the components and `shadcn/demo/` with zeiteisen's `oxfmt` (defaults).
- Hand-edits to shadcn's components: `shadcn/NOTES.md`. How `solid/` is built: `solid/NOTES.md`.
- `solid/` is a rewrite, not a translation (user decision, 2026-12-24): agents described what the React
  version does, others wrote it from that description without seeing the code. What an app sees is in
  `specs/app-shell.md` for both; the same browser tests (`solid/e2e/`) run against both, `npm run
  test:e2e:react` against `shadcn/demo/`.
