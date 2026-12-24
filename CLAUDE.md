# OhmTools design — working notes

What every OhmTools repo shares: `DESIGN.md` (the look), `CONVENTIONS.md` (language and code), `tokens/`
(values), `shadcn/src/` (components), `specs/` (their detail). Usage: `README.md`. Read `NOTES.md`
before touching tokens, components or outputs and put what concerns more than one place there, not here.

## Rules

- **The bare minimum and nothing else** (user decision). A rule enters `DESIGN.md` only when the user asks
  for it for every project; a decision made on one project goes into that project's `DESIGN.md`. Never
  turn a loose rule into a ban.
- **A change here is a change for every app.** Change a token, a fixed rule or an output format only when
  the user asks, and list first what it changes for which repo.
- Components and token values come from zeiteisen, never from another repo.
- Never edit a generated file (`shadcn/src/styles/ohmtools.css`, `shadcn/index.css`, `dist/*`, the colour
  table in `DESIGN.md`): edit `tokens/` or `scripts/outputs.mjs`, then `npm run build`.
- No npm dependencies outside `demo/`: other repos run `bin/ohmtools-design.mjs` straight from git.

## Checks

```sh
npm run check && npm test
cd demo && npm ci && npm run build && npm run test:e2e  # the components in a browser
```

Every visible change in the browser, too: 360 and 400 px, 844 × 390, 834 × 1194 and 1440 px, German and
English, light and dark. The app to try the components in is `demo/`.

## Language and comments

Rules for every OhmTools repo: `CONVENTIONS.md`. In short:

- Documents for users are German first with an English version (`README.md`, `README.en.md`), changed
  in the same commit.
- Code, comments, tests and script output are English. Interface texts and names already in use outside
  the repo (storage keys, link parameters, file formats) are not affected.
- Logic stays out of React, in the apps' `src/lib/`.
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
- Known, not to be solved now: browser checks take the most time, every agent scripts its own.
