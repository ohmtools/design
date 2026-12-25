# OhmTools design — working notes

What every OhmTools repo shares: `DESIGN.md` (the look), `CONVENTIONS.md`
(language and code), `tokens/` (values), `shadcn/src/` and `solid/src/`
(components), `specs/` (their detail), `cli/` (the command apps run and the
build of the generated files). Structure and usage: `README.md`. Read
`shadcn/NOTES.md` or `solid/NOTES.md` before touching the components there; what
concerns more than one place in them goes there, too.

## Rules

- **The bare minimum and nothing else** (user decisions, 2026-12-13): designs
  made from a long rule list came out monotone. A rule enters `DESIGN.md` only
  when the user asks for it for every project, which "user decision" on one app
  is not; a decision made on one project goes into that project's `DESIGN.md`
  and does not come back here. Never turn a loose rule into a ban.
- `DESIGN.md` says once, in its intro, what is fixed. Its sections do not label
  themselves "fixed" or "default", and it has no section on how to design or on
  what is left open (user decisions, 2026-12-13).
- **A change here is a change for every app.** Change a token, a fixed rule or
  an output format only when the user asks, and list first what it changes for
  which repo. A changed shared component, even a comment in it, every app has to
  copy again.
- Components and token values come from zeiteisen (the claude.ai doc
  "Zeiteisen-Redesign: Designentscheidungen" and the "Zeiteisen Redesign"
  canvas), never from another repo.
- Comments in the shared components point to "App shell" and "Back" in
  `specs/app-shell.md` and to `test/page-history.test.mjs` beside them: keep
  these headings and this path.
- Never edit a generated file (`src/styles/ohmtools.css`, `shadcn/index.css`,
  `solid/App.css`, `dist/*`, the colour table in `DESIGN.md`): edit `tokens/` or
  `cli/outputs.mjs`, then `bun run build`.
- No dependencies outside `shadcn/demo/` and `solid/`: other repos run
  `cli/ohmtools-design.mjs` straight from git, the React apps with Node. So
  `cli/` uses nothing that only Bun has; its tests may.
- `solid/` follows Solid's own recommendations (its skill in
  `solid/node_modules/solid-js/skills/`, its templates, Solid UI, UI SDK) and
  takes a well-kept library before logic of its own (user decisions,
  2026-12-24). Read `solid/NOTES.md` first; nothing is translated line by line
  from `shadcn/`.

## Checks

```sh
bun fmt && bun run check && bun run test
(cd shadcn/demo && bun ci && bun run build && bun run test:e2e)
cd solid && bun ci && bun lint && bun run build && bun run test --run && bun run test:e2e
```

`bun test` and `bun build` are Bun's own commands, not the scripts: always with
`run`.

Every visible change in the browser, too: 360 and 400 px, 844 × 390, 834 × 1194
and 1440 px, German and English, light and dark. The apps to try the components
in are `shadcn/demo/` and `solid/demo/`. A bug gets a failing test first;
nothing is only clicked through by hand.

## Language and comments

Rules for every OhmTools repo: `CONVENTIONS.md`. In short:

- Documents for users are German first with an English version (`README.md`,
  `README.en.md`), changed in the same commit.
- Code, comments, tests and script output are English. Interface texts and names
  already in use outside the repo (storage keys, link parameters, file formats)
  are not affected.
- Logic stays out of React and Solid, in the apps' `src/lib/`.
- A remark about a piece of code is a comment at that code, not a line in
  `NOTES.md` or `CLAUDE.md`. Only what neither the code nor a test can say, in
  one or two lines.

## Working with agents

User decisions, in Ultracode, too:

- An agent solves its task, checks it itself and is done. No second agent checks
  it. One check of the whole comes at the end; what it finds becomes new tasks.
- Never give out the same work twice: sort the tasks by cause and file first.
- Look at the machine first (`nproc`, `free -g`): with a browser or a build,
  about one agent per core.
- Fix findings, small ones too, one commit each. "Braucht eine Entscheidung" is
  only for large things, real doubt and what breaks a rule of the user.
