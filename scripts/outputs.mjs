import { cssColor, cssDimension, cssEasing, cssFont, hex, splitShadcn } from "./tokens.mjs";

const SOURCE = "github.com/ohmtools/design, generated from tokens/ by `npm run build`";

const decls = (list, indent = "  ") =>
  list.map(({ name, value }) => `${indent}--${name}: ${cssColor(value)};`).join("\n");

export const DESIGN_CSS = "shadcn/src/styles/ohmtools.css";

export function appCss() {
  return `/* The imported file is a copy from github.com/ohmtools/design and never edited
   in an app; the app's own CSS goes below. */
@import "./styles/ohmtools.css";
`;
}

// What `shadcn init` writes for shadcn/components.json, plus the design's own. When shadcn's output
// changes (new variables), change this and the tokens together.
export function shadcnCss(t) {
  const { shadcn, own } = splitShadcn(t.light);
  // Colours reversed and `--radius` after `chart-5`, as `shadcn init` writes them.
  const themeColors = [...own, ...[...shadcn].reverse()]
    .map(({ name, utility }) => `  --color-${utility}: var(--${name});`)
    .join("\n");
  const withRadius = (list) =>
    list.flatMap((c) => {
      const line = `  --${c.name}: ${cssColor(c.value)};`;
      return c.name === "chart-5" ? [line, `  --radius: ${cssDimension(t.radius)};`] : [line];
    });
  const amber = cssColor(t.light.find((c) => c.name === "warning").value);
  return `/* ohmtools/design: ${DESIGN_CSS} (copied by \`ohmtools-design add\`, do not edit) */
/* ${SOURCE}. */
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";
@import "@fontsource-variable/geist";
@import "@fontsource-variable/geist-mono";

@custom-variant dark (&:is(.dark *));

/* The block form: in the one-line form Tailwind 4.3 drops everything after
   the comma of a media query list. */
@custom-variant compact {
  @media (width >= 40rem), (height < 600px) and (orientation: landscape) {
    @slot;
  }
}
@custom-variant wide (@media (width >= 64rem));
@custom-variant short (@media (height < 600px) and (orientation: landscape));

@theme inline {
  --font-heading: var(--font-sans);
  --font-sans: ${cssFont(t.font)};
  --font-mono: ${cssFont(t.mono)};
${themeColors}
  --radius-sm: calc(var(--radius) * 0.6);
  --radius-md: calc(var(--radius) * 0.8);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) * 1.4);
  --radius-2xl: calc(var(--radius) * 1.8);
  --radius-3xl: calc(var(--radius) * 2.2);
  --radius-4xl: calc(var(--radius) * 2.6);
}

:root {
${withRadius(t.light).join("\n")}
}

.dark {
${decls(t.dark)}
}

@layer base {
  * {
    @apply border-border outline-ring/50;
  }
  body {
    @apply bg-background text-foreground;
  }
  html {
    @apply font-sans;
  }
  /* iOS pulls even a page with nothing to scroll in its rubber band. */
  html,
  body {
    overscroll-behavior: none;
  }
}

@utility popup-glass {
  background-color: color-mix(in oklab, var(--popover) 72%, transparent);
  -webkit-backdrop-filter: blur(24px) saturate(1.5);
  backdrop-filter: blur(24px) saturate(1.5);
  /* Tints of the foreground show on the glass in both modes. */
  --border: color-mix(in oklab, var(--foreground) 12%, transparent);
  --input: color-mix(in oklab, var(--foreground) 15%, transparent);
  --secondary: color-mix(in oklab, var(--foreground) 12%, transparent);
  --muted: color-mix(in oklab, var(--foreground) 6%, transparent);
  --accent: color-mix(in oklab, var(--foreground) 12%, transparent);
  /* The theme's are made for its own grounds: on the glass over a scrim they fell below 4.5:1. */
  --muted-foreground: color-mix(in oklab, var(--foreground) 70%, transparent);
  --destructive: color-mix(in oklab, var(--accent-red) 68%, var(--foreground));
  &:where(:not(.dark *)) {
    --warning: color-mix(in oklab, ${amber} 85%, var(--foreground));
  }
  @apply shadow-xl shadow-black/15 dark:shadow-black/60;
}

@keyframes ohm-in-right {
  from {
    opacity: 0;
    transform: translateX(48px);
  }
}
@keyframes ohm-in-left {
  from {
    opacity: 0;
    transform: translateX(-48px);
  }
}
@keyframes ohm-out-left {
  to {
    opacity: 0;
    transform: translateX(-48px);
  }
}
@keyframes ohm-out-right {
  to {
    opacity: 0;
    transform: translateX(48px);
  }
}

::view-transition-group(*),
::view-transition-old(*),
::view-transition-new(*) {
  animation-duration: ${cssDimension(t.durationIn)};
  animation-timing-function: ${cssEasing(t.easing)};
}

/* Without its own shot what stands still takes clicks while the rest moves. */
html[data-transition="panel"],
html[data-transition^="view-"] {
  view-transition-name: none;
}
html::view-transition {
  pointer-events: none;
}

html[data-transition="panel"] [data-vt="panel"] {
  view-transition-name: panel;
}
html[data-transition="panel"]::view-transition-new(panel):only-child {
  animation-name: ohm-in-right;
}
html[data-transition="panel"]::view-transition-old(panel):only-child {
  animation-name: ohm-out-right;
  animation-duration: ${cssDimension(t.durationOut)};
}

html[data-transition="forward"]::view-transition-old(root) {
  animation-name: ohm-out-left;
  animation-duration: ${cssDimension(t.durationOut)};
}
html[data-transition="forward"]::view-transition-new(root) {
  animation-name: ohm-in-right;
}
html[data-transition="back"]::view-transition-old(root) {
  animation-name: ohm-out-right;
  animation-duration: ${cssDimension(t.durationOut)};
}
html[data-transition="back"]::view-transition-new(root) {
  animation-name: ohm-in-left;
}

html[data-transition^="view-"] [data-vt="view"] {
  view-transition-name: view;
}
html[data-transition^="view-"]::view-transition-group(view) {
  animation: none;
}
html[data-transition^="view-"]::view-transition-old(view) {
  animation: none;
  opacity: 0;
}
html[data-transition="view-next"]::view-transition-new(view) {
  animation-name: ohm-in-right;
}
html[data-transition="view-previous"]::view-transition-new(view) {
  animation-name: ohm-in-left;
}

@media (prefers-reduced-motion: reduce) {
  *,
  ::before,
  ::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    animation-delay: 0ms !important;
    transition-duration: 0.01ms !important;
    transition-delay: 0ms !important;
  }
  ::view-transition-group(*),
  ::view-transition-image-pair(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    animation-delay: 0ms !important;
  }
}
`;
}

export function tokensCss(t) {
  return `/* ${SOURCE}. */
:root {
  color-scheme: light dark;
  --font-sans: ${cssFont(t.font)};
  --font-mono: ${cssFont(t.mono)};
  --radius: ${cssDimension(t.radius)};
  --space-divider: ${cssDimension(t.divider)};
  --space-divider-narrow: ${cssDimension(t.dividerNarrow)};
  --ease: ${cssEasing(t.easing)};
  --duration-in: ${cssDimension(t.durationIn)};
  --duration-out: ${cssDimension(t.durationOut)};
${decls(t.light)}
}

@media (prefers-color-scheme: dark) {
  :root {
${decls(t.dark, "    ")}
  }
}
`;
}

const latexName = (name) =>
  `ohm${name.replace(/(^|-)(\w)/g, (_, __, ch) => ch.toUpperCase())}`;

export function latexSty(t) {
  const list = t.light.filter((c) => !c.name.startsWith("sidebar"));
  const lines = list.map(({ name, value }) => {
    if ((value.alpha ?? 1) < 1) throw new Error(`latex: ${name} has alpha`);
    return `\\definecolor{${latexName(name)}}{HTML}{${hex(value).slice(1).toUpperCase()}}`;
  });
  return `% ${SOURCE}.
% Paper is light: these are the light-mode values.
\\NeedsTeXFormat{LaTeX2e}
\\ProvidesPackage{ohmtools-colors}[OhmTools design colours]
\\RequirePackage{xcolor}

${lines.join("\n")}

\\endinput
`;
}

export const TABLE_BEGIN = "<!-- tokens:begin (generated by npm run build) -->";
export const TABLE_END = "<!-- tokens:end -->";

export function colourTable(t) {
  const dark = new Map(t.dark.map((c) => [c.name, c.value]));
  const rows = t.light.map(
    ({ name, value, description }) =>
      `| \`${name}\` | \`${hex(value)}\` | \`${hex(dark.get(name))}\` | ${description} |`,
  );
  return [
    TABLE_BEGIN,
    "",
    "| Token | Light | Dark | Use |",
    "| --- | --- | --- | --- |",
    ...rows,
    "",
    TABLE_END,
  ].join("\n");
}

export function withColourTable(markdown, t) {
  const begin = markdown.indexOf(TABLE_BEGIN);
  const end = markdown.indexOf(TABLE_END);
  if (begin < 0 || end < begin) throw new Error("DESIGN.md: colour table markers missing");
  return markdown.slice(0, begin) + colourTable(t) + markdown.slice(end + TABLE_END.length);
}
