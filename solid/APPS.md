# Solid apps

**Start from the one of Solid's official [templates](https://github.com/solidjs/templates) (`solid-v2`) that fits
the app, keep its layout, scripts and config, and follow [Solid's documentation](https://v2.solidjs.com).** That alone
makes the apps alike. Whatever differs from the template needs a reason, and the reason stands in the app.

How the design comes into the app is in the [README](../README.en.md#solid-app-solidjs-2-tailwind-v4). Here stands only
what the templates leave open and all apps share. An app with a server follows Solid's recommendation at that time for
everything the server brings, also where that differs from this page.

## Where things go in `src/`

| Where                                                                | What                                                                                                                                                   |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| the template's files and folders                                     | what the template has there                                                                                                                            |
| `components/<part>/`                                                 | the components of one part of the app and what only they need. A part that others use, too, gets everything by props and does not know the app's state |
| `state/`                                                             | the state that several parts share: a `create…()` for each subject, called in a component and handed on by a context                                   |
| `lib/`                                                               | logic in plain TypeScript, without Solid ([`CONVENTIONS.md`](../CONVENTIONS.md#logic-and-interface)); Oxlint's `no-restricted-imports` holds that      |
| `lib/texts/`                                                         | the interface texts, `de.ts` and `en.ts`, which has the type of `de`                                                                                   |
| `components/ui/`, `components/ohmtools/`, `lib/ohmtools/`, `styles/` | the design's copies, never edited in an app                                                                                                            |

A popup, a panel or the settings are no route: they lie over a page, and the design's components see to the
browser's back.

**Only without a server:** signals at module level (in a `createRoot`), and calls at module level that need the browser,
such as `followColorScheme()` in `App.tsx`. On a server all visitors share a module, and there is no `matchMedia`.

## Packages

First what Solid has itself, then these, then code of our own. A package must support Solid 2, be kept up and
save more than a line or two.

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
| formatting                      | `oxfmt`                                                  |                                                                               |
| accessibility in tests          | `@axe-core/playwright`                                   |                                                                               |

For Solid 1 only: `@solid-primitives/page-visibility`, `@solid-primitives/autofocus`, `solid-devtools`. An undo list, not
the browser's history: `@solid-primitives/history`.

## Tests

Each thing is tested on the lowest level that can show it.

| Level                                        | For                                                                                                            |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `*.test.ts` beside the source, in Node       | logic: most of the tests                                                                                       |
| `*.test.tsx` beside the source, in a browser | components and state: what is shown and said, what runs again (`@solidjs/diagnostics`)                         |
| `e2e/*.spec.ts`, Playwright, on the build    | what a person does with the whole app; layout on every size, both languages, accessibility, the browser's back |

Components run in a real browser as in the template `with-vitest-browser-mode`, because jsdom has no layout and no popups;
in Chromium and in WebKit, as the whole app does. Any warning or error on the console fails a test.

## Versions

- As npm writes them (`^`), with the lock file committed.
- Betas and release candidates exactly, `@ui-sdk/*` in the version `ohmtools-design add` names. Solid UI's CLI turns that
  into a range: pin it again.
- Vitest and Playwright exactly, each in the same version as its packages for the browser.
- Raising a beta means running all tests.
