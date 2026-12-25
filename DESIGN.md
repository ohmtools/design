# OhmTools design

What OhmTools apps, web pages and documents have in common, and nothing
beyond it. Two projects should look related and work alike; they need not
look the same.

**Fixed:** the colour scheme ("Colour"), how the interface of a web app
behaves ("App shell", "Light and dark"), no uppercase text, no sharp
corners and the logo; beside them the accessibility baseline. The three
type sizes, spacing, the radii and motion are what the shared components
use, and other projects keep to them where they can.
Whatever is not named here belongs to the design.

The values live in [`tokens/`](tokens/), the web apps' shared components in
[`shadcn/src/`](shadcn/src/) for React and [`solid/src/`](solid/src/) for Solid.

## Colour

The scheme is shadcn's (base colour Neutral, shadcn's names) with a few
colours of its own. All values are in the table at the end; code uses the
token names, never the values.

- **Grounds are white and, in dark mode, OLED black** (`#000`). Text and an
  app's main action are neutral: black on white, white on black.
- **Red `#dc2626` (`accent-red`) is the brand colour**, the same in both
  modes, and every project shows it. How much is the project's call: one
  mark in a dense tool (today, a now-line), every chapter heading in a
  printed sheet. Red fills, lines and dots use `accent-red`; red text uses
  `destructive`, which is lighter in dark mode and readable on black.
- **Greys** come from the scheme (`muted`, `muted-foreground`, `border`,
  `ring`). Tints and shades of a token are fine.
- **What is told apart by colour** (kinds, series, curves, chapters) takes
  the data colours `kind-*`, in their order, before a project invents
  others.
- **A project may add colours of its own** where its content needs them (a
  subject colour, a chapter colour), under names of its own. They stand
  beside red without competing with it; where the two fight, red stays.
- `warning` (amber) for warnings, `destructive` for errors and for what
  destroys something.

## Type

- **Geist** for text, **Geist Mono** for numbers read as data (times, dates,
  values, versions). Bundled with the app, not loaded from a font CDN: apps
  run offline. A toolchain without Geist uses its own sans-serif.
- Formulas in a math font.
- An app's interface (controls, menus, dialogs) stays in Geist, so the apps
  feel alike. Content, titles and documents may take another typeface where
  it gives the project its character.
- **Three sizes: 12, 14 and 16px**, so type is mostly the same from project
  to project: 14px for text and controls, 12px for captions, hints and
  dense content, 16px for headings and, on phones, for inputs (it keeps iOS
  from zooming in). On paper the three sizes may shrink together, in the
  same ratio. Reading pages and paper may add sizes for their headings.
- **No uppercase text.**
- Weights and letter spacing belong to the design.

## Spacing

The shared components keep to these steps. Other projects do too where they
can, so the rhythm is the same from an app to a printed sheet.

- **A 4px scale**: 2, 4, 8, 12, 16, 24, 32, 48. Distances are steps of it.
- **8px within a group, 16px between groups.** Dense content goes down to
  4px and 2px.
- **One unit around every divider line, on both sides: 24px, 16px on
  phones.** The page's side padding is the same unit, so edges stay
  aligned.
- On paper the same scale, shrunk with the type. A dense sheet goes down
  the scale rather than off it.

## Shape

- **No sharp corners.** Anything with a border or a fill is rounded:
  buttons, fields, badges, tiles, boxes, cards, images, dialogs. Lines,
  axes and edges that run to the page or screen edge stay straight, and so
  do areas inside a drawing (a medium, a region of a plot): they are
  content, not interface.
- Three radii, the components' own: 6px for small parts (badges, tiles,
  blocks), 8px for controls (buttons, fields, menus), 10px for surfaces
  (boxes, cards, frames, dialogs). Small parts may be fully round
  (pills); check boxes may go down to 4px.
- Nested shapes keep their corners parallel: the inner radius is the
  outer one minus the gap between them.
- On paper the radii scale with the type: at 14px text they are 0.4, 0.6
  and 0.7em, at 10pt text about 4, 6 and 7pt.

## Light and dark

- Apps have both modes; the device decides (`prefers-color-scheme`), also when it
  changes while the app is open. No theme toggle.
- No white flash: the mode is set before the first paint.
- Print and PDF are light.

## App shell

What makes the web apps work alike: the same job is done by the same kind
of element in every app, and each screen size has its own element for it.

Apps build on shadcn/ui (`base-vega`), in Solid on Solid UI (`vega`), with the
design's stylesheet and take these elements from the shared components
(`npx --yes --allow-git=root github:ohmtools/design add …`, see the [README](README.md)). The
shared components are not rebuilt or restyled per app; a change to one goes
into this repository, for every app. What an app puts inside them, and its
whole content area, is the app's own design.

Three steps, the same content in other containers:

| Step | When | Devices |
| --- | --- | --- |
| Narrow | below 40rem | phones upright, narrow windows |
| Compact (`compact:`) | from 40rem, or under 600px height in landscape | phones turned sideways, iPads upright, small laptops |
| Wide (`wide:`) | from 64rem, at any height | iPads in landscape, desktops |

### Which group

What the person does picks the group; the group brings the element of each
step. An app names the group, never the element.

| Group | Component | Narrow | Compact | Wide |
| --- | --- | --- | --- | --- |
| View | `Views` | tabs in a bar at the bottom | tabs in the header | tabs in the header |
| Editing in the page | `PageEditor` | in the page where it fits, else a drawer | in the page where it fits, else a sheet from the right | in the page |
| Panel | `Panel` | page of its own | sheet from the right, over the content | sidebar beside the content, as wide as the person drags it |
| Area | `Area` | page of sections | page of sections | large dialog |
| Toast | `toast()` | above the bar | bottom right | bottom right |
| Expanding | `Expand` | in the page | in the page | in the page |
| Popup | `Popup`, in Solid `PopupMenu`, `PopupDialog` … | drawer from the bottom | menu, popover, dialog or question | menu, popover, dialog or question |

Ask in this order; the first yes decides:

1. A main view of equal rank, used on its own? **View.**
2. The point of the view, changed often, taking effect at once? **Editing
   in the page.**
3. Used beside the content, for longer and again and again? **Panel.**
4. An area of its own with sections, visited rarely (the settings)?
   **Area.**
5. Feedback on something that already happened? **Toast.**
6. Extra information in its place that blocks nothing? **Expanding.**
7. Anything else: short, once, then back to the content? **Popup.**

- No popups on phones, no drawers from compact on, no sidebar on phones.
- Settings are an area, never a panel: "General" first, "About" (name,
  version, link) last. Apps speak German and English, following the
  browser; the only language switch is in the settings.
- Tooltips and hover follow `hover: hover`, touch targets and gestures
  `pointer: coarse`, never the step. What a tooltip or a keyboard shortcut
  offers is reachable another way on a touch screen.
- Every state has a way forward: an empty state names what to do and has
  the button for it, an error offers "Try again".
- An app in the `AppShell` is one viewport tall: the page never scrolls,
  its regions do.

### Popups

| Kind | When | Leaving it without choosing |
| --- | --- | --- |
| Menu | a list of actions, or one choice that closes once picked | closes |
| Popover | details or small settings of one element, taking effect at once | closes |
| Dialog | a task with an end: inputs count only with the main button | runs Cancel |
| Question | before something that cannot be undone | runs Cancel |

- Leaving without choosing is a swipe down, a press outside, Esc or the
  back gesture. A popup with Cancel then runs Cancel, without asking; a
  popup without Cancel waits for its buttons.
- **Undo before questions**: deleting what can be brought back shows a
  toast with "Undo"; the question is for what cannot be undone.
- A button that destroys something is red and stands next to Cancel.
- At most one level on top: over a panel, a page or the settings a popup;
  over a popup only a dialog or a question. Never three.

## Motion

- Movement shows a change of state. The shared components use one easing
  (`cubic-bezier(0.2, 0, 0, 1)`, 560 ms coming in, 400 ms going out); pages
  and panels come in from the right, content that changes in a direction
  (the next week) from that side.
- Motion beyond that belongs to the design. An animation that explains
  something is welcome.
- **With `prefers-reduced-motion` nothing moves.** State changes
  still show, at once.

## Logo and icons

- The OhmTools mark and wordmark ([`assets/logo/`](assets/logo/)) are used
  as drawn, never recoloured, outlined, rotated or set in another
  font. The name is written "OhmTools", capital O and capital T, in
  every text, comment and image; only identifiers stay in lower case (the
  GitHub organisation `ohmtools`, URLs, paths, packages and commands).
- A logo is a glyph without a backdrop. In an app and on a web page it
  stands on the ground as it is, its ink following the ground.
- An app icon is that glyph on the backdrop of the platform it is installed
  on, and follows that platform's guidelines: on Apple devices the dark
  gradient of Apple's own dark icons, on Android the dark Material surface.
- The glyph is drawn to stand out on none of them, from what Apple's,
  Google's and Microsoft's guidelines share: simple and centred, geometric,
  in few planes, lit from above with a soft shadow. What makes it one of
  the family: a line in the ink that ends in a round terminal in the red,
  as the omega does.
- Backdrops, sizes and files: [`specs/icons.md`](specs/icons.md); the
  template is [`assets/app-icon.svg`](assets/app-icon.svg).
- Icons are [lucide](https://lucide.dev) by default; the shared components
  use it.

## Accessibility

On screen and on paper.

- Text contrast of at least 4.5:1 (3:1 for large type), in both modes.
- Colour is never the only cue: what a colour says is also written or
  shaped.
- Real buttons, links and labels; an icon-only button has an accessible
  name; everything works with a keyboard.

## Detail

The shared components at length, with their measurements and the lessons
from building them: [`specs/app-shell.md`](specs/app-shell.md). Sizes and
files for icons: [`specs/icons.md`](specs/icons.md). What a single project
decides for itself lives in that project, not here.

## Colours

Every token, as sRGB hex (the chart colours are OKLCH in the tokens).

<!-- tokens:begin (generated by npm run build) -->

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `background` | `#ffffff` | `#000000` | Page ground: white, OLED black in dark mode. |
| `foreground` | `#0a0a0a` | `#fafafa` | Text and icons on the background. |
| `card` | `#fafafa` | `#0a0a0a` | Card surface, a step above the ground: boxes, tiles and cards. |
| `card-foreground` | `#0a0a0a` | `#fafafa` | Text on card. |
| `popover` | `#fafafa` | `#262626` | Floating surfaces (popovers, menus, dialogs, sheets, drawers, toasts). The shared components show it as frosted glass: at 72 % over a blurred backdrop (`popup-glass`). |
| `popover-foreground` | `#0a0a0a` | `#fafafa` | Text and icons on popover. |
| `primary` | `#0a0a0a` | `#fafafa` | An app's main action: neutral, black on light, white on dark. |
| `primary-foreground` | `#fafafa` | `#0a0a0a` | Text and icons on primary. |
| `secondary` | `#e5e5e5` | `#1f1f1f` | Secondary buttons. |
| `secondary-foreground` | `#0a0a0a` | `#fafafa` | Text on secondary. |
| `muted` | `#f5f5f5` | `#111111` | Subtle fills: the tab track, hover of ghost and outline controls. |
| `muted-foreground` | `#6a6a6a` | `#a3a3a3` | Secondary text: descriptions, hints, captions, trailing notes, icons in lists. Not on secondary: there secondary-foreground. |
| `accent` | `#ebebeb` | `#1f1f1f` | Highlighted item in menus, lists and selects; a pressed toggle (an open panel's button). |
| `accent-foreground` | `#0a0a0a` | `#fafafa` | Text on accent. |
| `destructive` | `#dc2626` | `#ef4444` | Red text: errors, invalid fields, destructive menu items. A destructive button is filled accent-red. |
| `border` | `#e5e5e5` | `#1f1f1f` | Divider lines and borders. |
| `input` | `#e5e5e5` | `#262626` | Border of inputs and outline controls. |
| `ring` | `#a3a3a3` | `#525252` | Focus indication. |
| `chart-1` | `#ffa2a2` | `#ffa2a2` | Chart series 1 (lightest red). |
| `chart-2` | `#fb2c36` | `#fb2c36` | Chart series 2. |
| `chart-3` | `#e7000b` | `#e7000b` | Chart series 3. |
| `chart-4` | `#c10007` | `#c10007` | Chart series 4. |
| `chart-5` | `#9f0712` | `#9f0712` | Chart series 5 (darkest red). |
| `sidebar` | `#ffffff` | `#000000` | shadcn sidebar background: the ground. |
| `sidebar-foreground` | `#0a0a0a` | `#fafafa` | Text on sidebar. |
| `sidebar-primary` | `#0a0a0a` | `#fafafa` | Primary inside the sidebar. |
| `sidebar-primary-foreground` | `#fafafa` | `#0a0a0a` | Text on sidebar-primary. |
| `sidebar-accent` | `#f5f5f5` | `#1f1f1f` | Highlighted sidebar item. |
| `sidebar-accent-foreground` | `#0a0a0a` | `#fafafa` | Text on sidebar-accent. |
| `sidebar-border` | `#e5e5e5` | `#1f1f1f` | Sidebar borders. |
| `sidebar-ring` | `#a3a3a3` | `#525252` | Focus indication inside the sidebar. |
| `grid` | `#f0f0f0` | `#141414` | Lines inside a grid or chart (zeiteisen's hour lines), fainter than border. |
| `hour` | `#737373` | `#8a8a8a` | Labels on those lines (hours, axis ticks), in mono. |
| `accent-red` | `#dc2626` | `#dc2626` | The brand colour, the same in both modes: what must stand out (today, a now-line, a heading, the app tile) and the fill of destructive buttons. How much of it a project shows is the project's call. Tailwind: bg-red, text-red. |
| `accent-red-foreground` | `#ffffff` | `#ffffff` | Text and icons on accent-red. |
| `warning` | `#b45309` | `#fbbf24` | Hints and warnings, as amber text. |
| `surface` | `#fafafa` | `#0a0a0a` | A plain step above the ground for an area set apart or covered (zeiteisen's lecture-free day). |
| `kind-su` | `#f5f5f5` | `#111111` | Data colour, neutral (zeiteisen: SU lecture): block fill. |
| `kind-su-border` | `#d4d4d4` | `#2e2e2e` | Border of a kind-su block. |
| `kind-ue` | `#eff6ff` | `#0d1f3c` | Data colour, blue (zeiteisen: Ue exercise): block fill. |
| `kind-ue-border` | `#3b82f6` | `#2563eb` | Border of a kind-ue block. |
| `kind-pr` | `#ffedd5` | `#4a1a04` | Data colour, orange (zeiteisen: Pr laboratory): block fill. |
| `kind-pr-border` | `#ea580c` | `#f97316` | Border of a kind-pr block. |
| `kind-tu` | `#f0fdfa` | `#062b2a` | Data colour, teal (zeiteisen: Tu tutorial): block fill. |
| `kind-tu-border` | `#14b8a6` | `#0d9488` | Border of a kind-tu block. |
| `kind-s` | `#f5f3ff` | `#25104d` | Data colour, violet (zeiteisen: S seminar): block fill. |
| `kind-s-border` | `#8b5cf6` | `#7c3aed` | Border of a kind-s block. |
| `kind-wf` | `#f7fee7` | `#1a2e05` | Data colour, lime (zeiteisen: WF elective): block fill. |
| `kind-wf-border` | `#65a30d` | `#84cc16` | Border of a kind-wf block. |
| `block-kind` | `#404040` | `#d4d4d4` | Second line inside a coloured block (zeiteisen: the kinds). |
| `block-room` | `#525252` | `#a3a3a3` | Third line inside a coloured block (zeiteisen: the room, mono). |

<!-- tokens:end -->
