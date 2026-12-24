# OhmTools conventions

How every OhmTools repository writes its documents and its code. The look is
in [`DESIGN.md`](DESIGN.md).

## Language

- **Documents for users are German first, with an English second version**:
  the README and every other file written for the people who use, install or
  run the project. `README.md` is German, `README.en.md` English, and any
  other document follows the same pattern (`NAME.md`, `NAME.en.md`). The two
  say the same, link to each other at the top and change in the same commit.
- **Code is English, all of it**: identifiers, comments, test names, the
  output of scripts, configuration, workflows and hooks.
- Not code, and therefore not affected: the interface texts (German and
  English, see `DESIGN.md`), quotes and symbols from a German source, and
  names already in use outside the repository (storage keys, link parameters,
  file formats), which a rename would break.
- Working notes for developers and Claude (`CLAUDE.md`, `DESIGN.md`,
  `NOTES.md`, `specs/`) are not documents for users and keep the language
  they have.

## Logic and interface

Logic stays out of React and Solid: it is then tested without a browser and
survives a change of the framework (user decision, 2026-12-24).

- **`src/lib/` is plain TypeScript**: computing, parsing, validating, state
  transitions, storage. It imports neither React nor Solid, no library built on
  them, no component, no hook and no signal; each app's linter enforces that.
- **Components, hooks and signals connect**: they hold state, call `src/lib/`
  and show the result. A function in a component file that needs neither JSX
  nor an element on the screen belongs in `src/lib/`, with a test.
- Not affected: what the shared components bring along in `src/lib/ohmtools/`,
  and code that measures or moves elements.

## Comments

Code documents itself. Comments are the exception.

- **Say it in code first**: a better name, a type, a named constant, a small
  function. What the code does, or says already, gets no comment.
- **Hold it with a test**: that something is implemented in a particular way,
  and must stay so, is a test that fails when it is changed. Its name says
  why.
- **A comment stays only for what neither can say**: a workaround no test
  here can reach (a browser, a library, CSS, a workflow), the source of a
  formula or a value, a directive a tool reads. It gives the reason, in one
  or two lines.
- **It stands at its code**: a remark about a piece of code is a comment
  there, not a line in the working notes. Those hold what concerns more than
  one place (user decision, 2026-12-24).
- No headings between sections, no history, no commented-out code.
