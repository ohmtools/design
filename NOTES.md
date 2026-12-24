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
- The components cannot be run here, as there are no dependencies. Try them in a throwaway app: a folder
  with `node_modules` linked from zeiteisen, `ohmtools-design add --all`, a `src/lib/utils.ts`
  re-exporting `cn`, `tsc` in strict mode, and a demo page in Playwright. Format them with zeiteisen's
  `oxfmt` (defaults).
- Hand-edits to shadcn's components: `shadcn/NOTES.md`.
