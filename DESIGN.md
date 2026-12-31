# OhmTools design

What OhmTools apps, web pages and documents have in common, and nothing beyond
it. Two projects should look related and work alike; they need not look the
same.

**Fixed:** the colour scheme, how the interface of a web app behaves ("App
shell", "Light and dark"), no uppercase text, no sharp corners, the logo and the
accessibility baseline. The type sizes, spacing, radii and motion are what the
shared components use, and other projects keep to them where they can. Whatever
is not named here belongs to the design of the single project.

## Colour

All colours are in [`colors.css`](colors.css), under shadcn's names and a few of
our own. Code uses the names, never the values; tints and shades of a colour are
fine.

- **Grounds are white and, in dark mode, OLED black.** Text and an app's main
  action are neutral: black on white, white on black.
- **Red (`accent-red`) is the brand colour**, the same in both modes, and every
  project shows it. How much is the project's call: one mark in a dense tool,
  every chapter heading in a printed sheet. Fills, lines and dots use
  `accent-red`, text uses `destructive`.
- **What is told apart by colour** (kinds, series, curves, chapters) takes the
  data colours `kind-*`, in their order, before a project invents others.
- **A project may add colours of its own** where its content needs them, under
  names of its own. Where they compete with red, red stays.
- `warning` (amber) is for warnings, `destructive` for errors and for what
  destroys something.

## Type

- **Geist** for text, **Geist Mono** for numbers read as data (times, dates,
  values, versions), formulas in a math font. Fonts come with the app, not from
  a CDN: apps run offline. A toolchain without Geist uses its own sans-serif.
- An app's interface stays in Geist. Content, titles and documents may take
  another typeface where it gives the project its character.
- **Three sizes:** 14px for text and controls, 12px for captions, hints and
  dense content, 16px for headings and, on phones, for inputs (it keeps iOS from
  zooming in). Reading pages and paper may add sizes for their headings.
- **No uppercase text.**

## Spacing

- **A 4px scale**: 2, 4, 8, 12, 16, 24, 32, 48.
- **8px within a group, 16px between groups**, in dense content down to 4 and
  2px.
- **24px on both sides of a divider line and at the page's edges**, 16px on
  phones.

## Shape

- **No sharp corners** on anything with a border or a fill. Lines, axes, edges
  that run to the edge of the page or screen and areas inside a drawing stay
  straight.
- Three radii: 6px for small parts (badges, tiles), 8px for controls, 10px for
  surfaces (cards, frames, dialogs). Small parts may be fully round, check boxes
  go down to 4px.
- Nested corners are about parallel: the inner radius is about the outer one
  minus the gap.

On paper type, spacing and radii shrink together, in the same ratio.

## Light and dark

- Apps have both modes; the device decides (`prefers-color-scheme`), also when
  it changes while the app is open. No theme toggle.
- No white flash: the mode is set before the first paint.
- Print and PDF are light.

## App shell

What makes the web apps work alike: the same job is done by the same kind of
element in every app, and each screen size has its own element for it. Apps take
these elements from the shared components, for Solid in [`solid/`](solid/), for
React in [`shadcn/`](shadcn/). They are not rebuilt or restyled per app. What an
app puts inside them, and its whole content area, is the app's own design.

| Step                 | When                                           | Devices                                              |
| -------------------- | ---------------------------------------------- | ---------------------------------------------------- |
| Narrow               | below 40rem                                    | phones upright, narrow windows                       |
| Compact (`compact:`) | from 40rem, or under 600px height in landscape | phones turned sideways, iPads upright, small laptops |
| Wide (`wide:`)       | from 64rem, at any height                      | iPads in landscape, desktops                         |

### Which group

What the person does picks the group; the group brings the element of each step.
Ask in this order; the first yes decides:

1. A main view of equal rank, used on its own? **View.**
2. The point of the view, changed often, taking effect at once? **Editing in the
   page.**
3. Used beside the content, for longer and again and again? **Panel.**
4. An area of its own with sections, visited rarely (the settings)? **Area.**
5. Feedback on something that already happened? **Toast.**
6. Extra information in its place that blocks nothing? **Expanding.**
7. Anything else: short, once, then back to the content? **Popup.**

| Group               | Narrow                                   | Compact                                                | Wide                                                       |
| ------------------- | ---------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------- |
| View                | tabs in a bar at the bottom              | tabs in the header                                     | tabs in the header                                         |
| Editing in the page | in the page where it fits, else a drawer | in the page where it fits, else a sheet from the right | in the page                                                |
| Panel               | page of its own                          | sheet from the right, over the content                 | sidebar beside the content, as wide as the person drags it |
| Area                | page of sections                         | page of sections                                       | large dialog                                               |
| Toast               | above the bar                            | bottom right                                           | bottom right                                               |
| Expanding           | in the page                              | in the page                                            | in the page                                                |
| Popup               | drawer from the bottom                   | menu, popover, dialog or question                      | menu, popover, dialog or question                          |

- Settings are an area, never a panel: "General" first, "About" (name, version,
  link) last. Apps speak German and English, following the browser; the only
  language switch is in the settings.
- Tooltips and hover follow `hover: hover`, touch targets and gestures
  `pointer: coarse`, never the step. What a tooltip or a keyboard shortcut
  offers is reachable another way on a touch screen.
- Every state has a way forward: an empty state names what to do and has the
  button for it, an error offers "Try again".
- An app is one viewport tall: the page never scrolls, its regions do.

### Popups

| Kind     | When                                                            | Leaving it without choosing |
| -------- | --------------------------------------------------------------- | --------------------------- |
| Menu     | a list of actions, or one choice that closes once picked        | closes                      |
| Popover  | details or small settings of one element, taking effect at once | closes                      |
| Dialog   | a task with an end: inputs count only with the main button      | runs Cancel                 |
| Question | before something that cannot be undone                          | runs Cancel                 |

- Leaving without choosing is a swipe down, a press outside, Esc or the back
  gesture. A popup without Cancel waits for its buttons.
- **Undo before questions**: deleting what can be brought back shows a toast
  with "Undo"; the question is for what cannot be undone.
- A button that destroys something is red and stands next to Cancel.
- At most one level on top: over a panel, a page or the settings a popup; over a
  popup only a dialog or a question.

## Motion

- Movement shows a change of state, with one easing
  (`cubic-bezier(0.2, 0, 0, 1)`), 560 ms coming in and 400 ms going out. Pages
  and panels come in from the right, content that changes in a direction (the
  next week) from that side. Menus, popovers, dialogs and tooltips take 200 ms;
  toasts 400 ms coming in and 200 ms going out; a drawer has an easing of its
  own.
- Motion beyond that belongs to the design. An animation that explains something
  is welcome: smooth before exact on its way, exact at both ends. It takes two
  seconds at most, longer only if the thing itself does, in the slow motion that
  is shown.
- **With `prefers-reduced-motion` nothing moves**; state changes still show, at
  once.

## Logo and icons

- The mark and the wordmark ([`assets/logo/`](assets/logo/)) are used as drawn,
  never recoloured, outlined, rotated or set in another font. The name is
  written "OhmTools"; only identifiers stay in lower case.
- A logo is a glyph without a backdrop, its ink following the ground. An app
  icon is that glyph on the backdrop of the platform it is installed on.
- The glyphs are one family: simple, centred and geometric, lit from above, with
  a line in the ink that ends in a round red terminal, as the omega does.
  Measurements and files: [`assets/README.md`](assets/README.md).
- Icons are [lucide](https://lucide.dev) by default.

## Accessibility

On screen and on paper.

- Text contrast of at least 4.5:1 (3:1 for large type), in both modes.
- Colour is never the only cue: what a colour says is also written or shaped.
- Real buttons, links and labels; an icon-only button has an accessible name;
  everything works with a keyboard.
