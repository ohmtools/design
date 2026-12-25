# Solid apps

**Start from the one of Solid's official
[templates](https://github.com/solidjs/templates) (`solid-v2`) that fits the
app, keep its layout, scripts and config, and follow
[Solid's documentation](https://v2.solidjs.com).** That alone makes the apps
alike. Whatever differs from the template needs a reason, and the reason stands
in the app.

How the design comes into the app is in the
[README](../README.en.md#solid-app-solidjs-2-tailwind-v4). Here stands only what
the templates leave open and all apps share. An app with a server follows
Solid's recommendation at that time for everything the server brings, also where
that differs from this page.

## Where things go in `src/`

| Where                                                                | What                                                                                                                                                   |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| the template's files and folders                                     | what the template has there                                                                                                                            |
| `components/<part>/`                                                 | the components of one part of the app and what only they need. A part that others use, too, gets everything by props and does not know the app's state |
| `state/`                                                             | the state that several parts share: a `create…()` for each subject, called in a component and handed on by a context                                   |
| `lib/`                                                               | logic in plain TypeScript, without Solid ([`CONVENTIONS.md`](../CONVENTIONS.md#logic-and-interface)); the linter's `no-restricted-imports` holds that |
| `lib/texts/`                                                         | the interface texts, `de.ts` and `en.ts`, which has the type of `de`                                                                                   |
| `components/ui/`, `components/ohmtools/`, `lib/ohmtools/`, `styles/` | the design's copies, never edited in an app                                                                                                            |

A popup, a panel or the settings are no route: they lie over a page, and the
design's components see to the browser's back.

**Only without a server:** signals at module level (in a `createRoot`), and
calls at module level that need the browser, such as `followColorScheme()` in
`App.tsx`. On a server all visitors share a module, and there is no
`matchMedia`.

## The first picture

Most of the wait on a phone is for the app's code. `index.html` therefore holds
a picture of the app's frame, drawn by Solid as the app is built, and everything
the browser needs for it: one answer of the server, about 15 kB. In faltung on a
slow phone connection it stands after 0.3 s instead of 1.8 s.

- **`<ShellPicture>`** in the `<body>` of `Document.tsx`, before
  `props.children`: brand, buttons, views and what else is the same whatever the
  app has stored or finds in its address. The rest stays empty. It is built from
  the same parts as the app, but none that need the browser; the step comes from
  the style sheet (`narrow:`, `wide:`), the language from `<html lang>`
  (`PictureText`). `AppShell` takes its place within one frame.
- **A script in the `<head>`**, inline, sets `dark` and `lang` before anything
  is drawn. Its hash stands in the server's Content-Security-Policy, and a test
  compares both.
- **The style sheet** goes into `index.html` after the build, behind the app's
  `<script>`, before the service worker takes up the files.
- **No other font** than the text's: each one competes with the app's code.
- A browser test holds the code back, notes where each icon and each word is,
  and expects the app to have them there, on every step and in both languages.

The design's popups, the editor's drawer, tooltips and toasts load their code
after the app's first picture (`late.ts`); their buttons stand from the start,
and a press before that counts. What an app itself shows only later it loads
with Solid's `lazy`.

## Packages

First what Solid has itself, then these, then code of our own. A package must
support Solid 2, be kept up and save more than a line or two.

| Need                            | Package                                                  | Not used                                                                      |
| ------------------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------------- |
| popups, forms, toasts, calendar | the design's components, on Solid UI and `@ui-sdk/solid` | UI SDK's `presentation` and Solid UI's `Drawer`: do not follow a turned phone |
| icons                           | `@lucide/solid`                                          |                                                                               |
| classes                         | `clsx`, `tailwind-merge`, `class-variance-authority`     |                                                                               |
| media queries                   | `@solid-primitives/media`                                |                                                                               |
| measuring, listeners            | `@solid-primitives/resize-observer`, `event-listener`    |                                                                               |
| debounce, frames                | `@solid-primitives/scheduled`, `raf`                     |                                                                               |
| keyboard shortcuts              | `@ui-sdk/solid/shortcuts`                                | `@tanstack/solid-hotkeys`: UI SDK is there already                            |
| what the device remembers       | `createLocalStorage` of `@ui-sdk/core`                   |                                                                               |
| texts in German and English     | `@solid-primitives/i18n`                                 | paraglide: a build step and generated code                                    |
| clipboard, share sheet          | `@solid-primitives/clipboard`, `share`                   |                                                                               |
| formulas                        | `katex`, loaded after the first view                     | mathjs to compute them: a quarter of faltung's first load                     |
| offline, installing             | `vite-plugin-pwa`                                        |                                                                               |
| accessibility in tests          | `@axe-core/playwright`                                   |                                                                               |

For Solid 1 only: `@solid-primitives/page-visibility`,
`@solid-primitives/autofocus`, `solid-devtools`. An undo list, not the browser's
history: `@solid-primitives/history`.

## Tools

[Bun](https://bun.com) installs and runs everything, where the templates use
Node and npm (user decision, 2026-12-25). Vite builds, Vitest and Playwright
test: `bun test` has no browser mode.

- `bun check`, `bun lint` and `bun fmt` take the place of `typescript`, `oxlint`
  and `oxfmt`. The linter reads `oxlint.config.ts`, because `bunfig.toml` cannot
  take over the rules of `eslint-plugin-solid`.
- `bun test` and `bun build` are Bun's own commands. The scripts of that name
  run with `bun run`.
- `run.bun` in `bunfig.toml` keeps the scripts on Bun where Node is installed,
  too.
- With `printWidth = 100` the design's copies pass the app's formatter and
  linter as they come.
- `tsconfig.json` names only what differs from TypeScript's defaults.
- `packageManager` in `package.json` is the version of Bun, also for the CI.

## Tests

Each thing is tested on the lowest level that can show it.

| Level                                        | For                                                                                                            |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `*.test.ts` beside the source, without a page | logic: most of the tests                                                                                       |
| `*.test.tsx` beside the source, in a browser | components and state: what is shown and said, what runs again (`@solidjs/diagnostics`)                         |
| `e2e/*.spec.ts`, Playwright, on the build    | what a person does with the whole app; layout on every size, both languages, accessibility, the browser's back |

Components run in a real browser as in the template `with-vitest-browser-mode`,
because jsdom has no layout and no popups; in Chromium and in WebKit, as the
whole app does. Any warning or error on the console fails a test.

## Versions

- As Bun writes them (`^`), with the lock file committed.
- Betas and release candidates exactly, `@ui-sdk/*` in the version
  `ohmtools-design add` names. Solid UI's CLI turns that into a range: pin it
  again.
- Vitest and Playwright exactly, each in the same version as its packages for
  the browser.
- Raising a beta means running all tests.
