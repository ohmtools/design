<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo/banner-dark.en.png">
  <img src="assets/logo/banner-light.en.png" alt="OhmTools: the shared design of all tools">
</picture>

Deutsche Fassung: [README.md](README.md)

# OhmTools Design

> **Note:** Most of this project was generated with AI: code, configuration
> and documentation were written with
> [Claude Code](https://claude.com/claude-code).

What OhmTools apps, web pages and documents have in common, and nothing else:
the colours, how the interface behaves, no uppercase text, no sharp corners, the
logo and the accessibility baseline. Everything else belongs to each project.

|                            |                                                                           |
| -------------------------- | ------------------------------------------------------------------------- |
| [`DESIGN.md`](DESIGN.md)   | the rules                                                                 |
| [`colors.css`](colors.css) | the colours, light and dark: the themes for Solid and React build on them |
| [`solid/`](solid/)         | the components for Solid with theme, demo and tests                       |
| [`shadcn/`](shadcn/)       | the components for React, likewise                                        |
| [`assets/`](assets/)       | the logo and the template for app icons                                   |
| [`cli/`](cli/)             | the command `ohmtools-design`, which copies the components into an app    |

## Usage

As with shadcn/ui, an app holds a copy of the components. The command sees by
`solid-js` in the `package.json` which version it needs:

```sh
bunx github:ohmtools/design list            # what there is
bunx github:ohmtools/design add app-shell   # copies it, with all that belongs to it
bunx github:ohmtools/design check           # for the CI: are the copies unchanged?
```

`bunx` keeps the design in its cache for up to a day: after `bun pm cache rm` it
fetches a newer one at once.

React apps with npm write `npx --yes --allow-git=root github:ohmtools/design`
instead.

1. Set up an app with one of [Solid's
   templates](https://github.com/solidjs/templates) (`solid-v2`) or, for React,
   by [shadcn's guide](https://ui.shadcn.com/docs/installation/vite), with
   Tailwind v4 and `cn` in `src/lib/utils.ts`. The settings a Solid app needs
   for it are in [`solid/README.md`](solid/README.md#in-an-app).
2. Run `add ohmtools app-shell views panel` and whatever else it needs, and
   install the packages the command names at the end.
3. Import both at the top of the app's CSS, in place of `@import "tailwindcss"`:

   ```css
   @import "./styles/colors.css";
   @import "./styles/ohmtools.css";
   ```

   In a React app the two lines replace everything `shadcn init` has written into
   the CSS.

4. Go on in [`solid/README.md`](solid/README.md) or
   [`shadcn/README.md`](shadcn/README.md).

Copies are never edited in the app. A change comes here first, then `add` brings
it into each app. A page without the components takes only `colors.css`.

## Changing the design

All it needs is [Bun](https://bun.com) 1.5 or later. Colours are in
`colors.css`, components in `solid/src/` and `shadcn/src/`.

```sh
bun fmt && bun run test      # at the root

cd solid                     # or shadcn/demo
bun install
bunx playwright install chromium webkit firefox
bun dev                      # look at the demo
bun run build
bun run test --run           # only in solid/
bun run test:e2e
```

## License

BSD-3-Clause, see [LICENSE](LICENSE).
