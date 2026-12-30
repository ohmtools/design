# OhmTools design: working notes

`README.md` says what is where. Read `solid/README.md` or `shadcn/README.md`
before touching the components there.

## Rules

- **The bare minimum and nothing else** (user decision, 2026-12-13): designs
  made from a long rule list came out monotone. A rule enters `DESIGN.md` only
  when the user asks for it for every project; a decision on one project goes
  into that project. Never turn a loose rule into a ban.
- **A change here is a change for every app.** Change a colour, a rule or a
  component's behaviour only when the user asks, and list first what it changes
  for which repo.
- Components and colours come from zeiteisen, never from another repo.
- A colour is changed in `colors.css` and nowhere else.
- No dependencies outside `shadcn/demo/` and `solid/`: apps run
  `cli/ohmtools-design.mjs` straight from git, the React ones with Node.
- `solid/` follows Solid's own recommendations (its skill in
  `solid/node_modules/solid-js/skills/`, its templates, Solid UI, UI SDK) and
  takes a well-kept library before logic of its own. Nothing is translated from
  `shadcn/` (user decisions, 2026-12-24).

## Checks

```sh
bun fmt && bun run test
(cd shadcn/demo && bun ci && bun run build && bun run test:e2e)
cd solid && bun ci && bun lint && bun run build && bun run test --run && bun run test:e2e
```

Look at every visible change in the browser, too: 360 and 400 px, 844 × 390, 834
× 1194 and 1440 px, German and English, light and dark. A bug gets a failing
test first.

## Language and comments

The same in every OhmTools repo:

- Documents for users are German first with an English version (`README.md`,
  `README.en.md`), changed in the same commit. Everything else is English: code,
  comments, tests, script output, working notes. Interface texts and names
  already in use outside the repo are not affected.
- Logic stays out of React and Solid, in the apps' `src/lib/`, and is tested
  there.
- Code documents itself, and a test holds what must stay so. A comment is only
  for what neither can say, in one or two lines, at its code.

## Working with agents

User decisions, in Ultracode, too:

- An agent solves its task, checks it itself and is done. One check of the whole
  comes at the end; what it finds becomes new tasks.
- Never give out the same work twice: sort the tasks by cause and file first.
- With a browser or a build, about one agent per core.
- Fix findings, small ones too, one commit each. "Braucht eine Entscheidung" is
  only for large things, real doubt and what breaks a rule of the user.
- Simple, readable code comes first. What a fix costs shows only once it stands:
  write it, then judge its diff before the commit. If it makes the code clearly
  more complicated for a rare case that does little harm, look for a simpler
  one, else drop it and add the case to `KNOWN_ISSUES.md`.
- Read `KNOWN_ISSUES.md` before looking for bugs: what stands there is left on
  purpose.
- Nobody prints an app. Bad Wi-Fi is common and has to work.

Before fixing a bug:

- Write down in one sentence what shall hold, with a case in which nothing may
  happen. Test both.
- Read why the lines are as they are: `git log -L <from>,<to>:<file>`. A shallow
  clone needs `git fetch --unshallow` first.
- If an earlier fix has already changed the same behaviour, do not patch it
  again: an Opus agent thinks the whole rule through anew.
- A picture in `solid/e2e/*-snapshots/` is not taken anew to suit the code, only
  where the look was meant to change.
