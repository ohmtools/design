# The app shell in detail

The long form of "App shell", "Light and dark" and "Motion" in
[`DESIGN.md`](../DESIGN.md): how the shared components in
[`shadcn/src/`](../shadcn/src/) behave, with their measurements and the
lessons learned while building them. It holds for every app that uses the
shared components, because it describes them. It says nothing about an
app's content area: that is the app's own design.

Names and code are React's. The components for Solid in
[`solid/src/`](../solid/src/) behave the same, under the names in
[`solid/NOTES.md`](../solid/NOTES.md), except for this:

- A turned device builds nothing anew: every element stays and changes its look. What
  is said here about `Kept`, `useInTurn`, sorting panels by `key` and
  handlers of the capture phase holds for React only.
- What the design says itself ("Close", "Back") is no prop: it follows the
  `locale` of `AppShell`.
- Wherever the focus is lost to nothing, what lies on top takes it: what was
  used last in there, else what scrolls in it.
- The second half of a double press (within 500 ms and 16px) counts only on
  the surface the first was on, not on what that has opened or uncovered.
- On phones a dialog with `page` is a page over another popup, too, not a
  second drawer.
- Toasts stand above a phone's open drawer. F6 leads from a dialog to them and
  back.
- View Transitions move only the sidebars; pages and sheets move by CSS.

Section names in quotes that are not found here refer to zeiteisen's own
rules ([its `DESIGN.md`](https://github.com/ohmtools/zeiteisen/blob/main/DESIGN.md)).

## Light and dark

- Both modes, always; the device decides (`prefers-color-scheme`), also when
  it changes while the app is open. **No theme toggle.**
- No white flash: the mode is set before the first paint. shadcn apps: a
  blocking `<script src="/dark.js">` in `<head>` (a file, not inline, so the
  CSP needs no hash) sets the `.dark` class, a `ThemeProvider` keeps it in
  sync. Solid apps: the same script inline, with its hash in the CSP, because
  their first picture stands in `index.html` and would wait for a file
  ([`solid/APPS.md`](../solid/APPS.md#the-first-picture)). Plain pages:
  `dist/tokens.css` switches by media query alone.

  ```js
  // public/dark.js
  document.documentElement.classList.toggle(
    "dark",
    matchMedia("(prefers-color-scheme: dark)").matches,
  );
  ```

  A page shipped as one file with no CSP of its own (a Claude.ai artifact,
  lernhelfer-skript) has no `ThemeProvider`. It inlines a script that also
  keeps the class in sync, which printing needs, too: the browser prints in
  the light scheme and reports that as a change.

  ```js
  {
    const query = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => document.documentElement.classList.toggle("dark", query.matches);
    apply();
    query.addEventListener("change", apply);
  }
  ```

- `<meta name="color-scheme" content="light dark">` and one `theme-color`
  per scheme with the `background` token: `#ffffff` light, `#000000` dark.
- Print and PDF are light.

## App shell

- Full width, no max-width container. **Every step is exactly one viewport
  tall, the page never scrolls**: content, panels and pages scroll inside
  themselves. Nor does it bounce: `html` and `body` have
  `overscroll-behavior: none` (the design's stylesheet), else iOS pulls the
  page in its rubber band and takes a horizontal swipe for that pull (found
  in zeiteisen, 2026-10-25).
- **Every region that scrolls is `relative`.** An absolutely positioned
  element inside it without a positioned ancestor (`sr-only` text in a
  button is one) is laid out against the document, escapes the region's
  clipping and makes the document taller; `scrollIntoView` then scrolls the
  document and the header leaves the screen (found in lernhelfer-skript,
  2026-10-25). Check that `document.documentElement.scrollHeight` equals
  `innerHeight` on every view.
- **Three steps, the same content in other containers** (the `compact:`,
  `wide:` and `short:` variants of the design's stylesheet; in script `useStep()`
  from `steps.ts`, see "Shared components"):

  | Step | When | Devices | Layout |
  | --- | --- | --- | --- |
  | Narrow (base) | below 40rem | phones upright, narrow windows | one column; header on top, the view's tabs and controls in a bar at the bottom, within thumb reach; panels and settings are pages of their own with a back arrow; every popup is a drawer |
  | Compact (`compact:`) | from 40rem, or under 600px height in landscape | phones turned sideways, iPads upright (744–834px), small laptops | one header row with everything (the views take a second one where it does not hold them, on `short:` screens they scroll in it); panels as a sheet from the right (380px, or the panel's width if wider), over the content; popups; settings a page |
  | Wide (`wide:`) | from 64rem, at any height | large iPads upright (1024px), iPads in landscape (also under Safari's tab and favourites bars), desktops and laptops | panels as a sidebar beside the content (340px unless the panel names its width; the person drags it within the panel's range, at most half the window), closable; two side by side from 100rem where the app allows; settings a dialog |

  Wide only where the content and the sidebar fit side by side: at 1024px a
  week of five days plus the 340px sidebar fit, at 834px they do not (user
  decision, 2026-10-25). The width alone decides (user decision,
  2026-12-17; the wide step needed 700px of height, then 600px): a sidebar
  takes width, not height, and an iPad in landscape under Safari's tab and
  favourites bars (about 1194 × 667, an iPad mini about 1133 × 577) kept
  only a sheet over its content. A short wide window is wide and `short:`
  at once: sidebars, a lower header, less in each line, and the app's
  content arranged for little height where it needs to be (the app's own
  design). iPads upright take the
  compact step, not the phone's: their width holds the whole content, and
  popups at the element are what iPads do. Orientation counts only for
  `short:`; a tall, narrow desktop window takes the step of its width. Put
  `interactive-widget=resizes-visual` into the viewport meta, so the
  on-screen keyboard never changes the step. It covers the page instead, and
  Safari does not reliably move a field out from under it (iPad, found in
  bandkante, 2026-12-17): call `keepFieldsAboveKeyboard()` from
  `lib/ohmtools/keyboard.ts` once at the start, which lifts the page while a
  covered field is typed in, by at most what the keyboard covers: a field
  scrolled away does not take the page along. It cannot show a field taller than what the
  keyboard leaves (a long text area): the app shortens that one itself.

  `short:` (under 600px height in landscape) lowers the header and puts less
  in each line, on compact and wide screens alike. What only cares about width keeps `lg:` / `md:`.
- **A header**, 56px (48px on `short:` screens): left the app tile (red,
  with the name) or what the view belongs to, then the view's tabs and
  navigation from compact on; right the panels' icon buttons, then the
  settings last. When one row does not hold everything from compact on (an
  iPad upright in German, a small phone turned sideways), the view's tabs
  and controls move to a second row under it. On `short:` screens a second row
  would cost the content the height it lacks (on 568 × 320 with a large font
  nothing was left of it, found in bandkante, 2026-12-22): they put less in
  each part, and what still does not fit scrolls sideways in its place, the
  picked tab in sight, down to 64px; only with less than that the views take
  the second row there too. They never lie over the buttons. The app's own parts
  give way first: `AppShell` measures the row only after the brand and the
  buttons have reacted to the same resize (a name that hides, controls that
  shorten), or a second row would flash up while a window is dragged narrower
  (found in bandkante, 2026-12-22). The views are
  measured at their own full width, wherever they stand, so the header does
  not waver between one row and two; they move to the other row, and
  to the bar at the bottom of a phone, as they are, with the focus and what is
  typed in them (a field left before the turn does not get the focus back); a part that may truncate (a long name) needs a `max-w-*` of the app's to do so.
  In the bar at the bottom of a phone tabs that do not all fit share its width:
  the short ones keep theirs, the long ones end in an ellipsis (a label of
  several parts in the part that is an element, `<span>`). On phones the left part gives way
  to the buttons (a long name truncates). The page has one `<h1>`, `sr-only`
  if nothing shows it.
- **Settings are never a panel**, so an app can grow its settings without
  crowding a sidebar: a dialog on wide screens, a page on phones and compact
  screens (user decision, 2026-10-25). One section per topic, the same
  sections on every step: "General" first (the language as tabs, the
  languages named in themselves; what else concerns the whole app), "About"
  last (name, version in mono, GitHub link, debug info). The version (from
  `package.json`, put in at build time) tells which deploy a browser runs.
  `SettingsDialog` and `SettingsPage` build both (see "Shared components").
  - Wide: a centred dialog of up to 1000×720, at least 24px off the
    screen's edges (16px at the top and bottom on `short:` screens), frosted glass like every popup. Left the sections,
    240px: the title "Settings" over ghost buttons with an icon, the open
    one filled `accent` and semibold (`aria-current="page"`), a `border`
    line on their right. Right the open section's title (16px semibold)
    with the close button, its content below, scrolling inside the dialog.
    Groups within a section are split by lines, 24px around each: give each
    group an element of its own, the section draws the lines. Dialogs the
    settings open stand over them.
  - Narrow and compact: a page in place of the view (back arrow, title
    "Settings"), listing the sections as 56px rows: a 20px muted icon, the
    name, what is set now muted at the right (language, mode, version in
    mono), a chevron; lines between the rows from the name on. A section
    opens as a page one level deeper; its back arrow and the browser's back
    return to the list ("Back").
- **A page of its own** (a panel on phones, the settings on phones and
  compact screens) replaces the view:
  - It takes the focus as it opens, without a focus ring: the next Tab is
    its back arrow. A field that focuses itself keeps the focus. Back in the
    settings' list the focus is on the row of the section just left.
  - Of two pages (the settings opened from a panel on phones) the one opened
    last covers the other; the browser's back leaves its levels first ("Back").
    The one under it stays open and keeps its history entry, so the next back
    closes it, not the app. On compact screens, where the panel is a sheet over
    everything, the sheet goes while a page opened later is there and comes back
    after it, scrolled to where it was, the focus on the button in its content
    that opened the page. The app does not hide the panel itself (`open={… && !settings.open}`):
    to the shell that closes it, and its entry is gone (found in bandkante,
    2026-12-22).
  - As it closes, the focus returns to what opened it ("Back").
  - Esc does what the back arrow does, one level per press, however long it
    is held. What lies over the page (drawer, popup, menu, dialog) takes Esc
    first, and so does a field that uses it, with `preventDefault` or
    `stopPropagation`.
- Page, header, bars, sheets and toasts pad by `env(safe-area-inset-*)`
  (needs `viewport-fit=cover` in the viewport meta).
- **No haze over the status bar.** iOS 26 blurs and darkens the top edge of
  an installed web app (the "scroll edge effect") unless a fixed box over
  10px tall paints one colour at the top edge. `AppShell` puts a band of
  the ground there, 12px under the status bar (the header's top padding,
  2px more of it there), in installed iOS apps only and not on `short:`
  screens, under every popup (found in zeiteisen, 2026-12-10). The status
  bar of an installed app is no part of the page unless an app sets
  `black-translucent`, which the design does not: the top inset is 0 there.
- Transient feedback is a toast (sonner), never a panel: on phones above the
  bottom bar, elsewhere bottom right.
- Every state has a way forward: an empty state names what to do with its
  buttons right there, an error offers "Try again". Destructive buttons are
  red and stand next to "Cancel".

### Elements by step

Each step has its own elements for the same job; an element of one step
never shows up on another (user decision, 2026-10-25). **No popups on
phones, no drawers from compact on, no sidebar on phones, no pages of their
own on wide screens** except the views behind tabs.

| Element | Narrow | Compact | Wide |
| --- | :---: | :---: | :---: |
| Drawer from the bottom | ✓ | ✗ | ✗ |
| Popup: popover, menu, a select's list, dialog, question | ✗ | ✓ | ✓ |
| Sidebar | ✗ | ✓ a sheet from the right over the content, 380px (or the panel's width), full height, one at a time | ✓ beside the content, 340px (or the panel's width), the person drags it wider or narrower; from 100rem up to two side by side |
| Page of its own (a panel, the settings) | ✓ | settings only | ✗ |
| Views behind tabs | ✓ in the bar at the bottom | ✓ in the header | ✓ in the header |
| Editing in the page | ✓ where it fits, else a drawer | ✓ where it fits, else a sheet from the right | ✓ |
| Expanding in the page | ✓ | ✓ | ✓ |
| Toast | ✓ above the bar at the bottom | ✓ bottom right | ✓ bottom right |
| Bar at the bottom | ✓ | ✗ | ✗ |
| Header with everything | ✗ | ✓ | ✓ |
| Tooltip, hover | ✗ | with a mouse (`hover: hover`) | ✓ |
| Keyboard shortcuts | ✗ | with a keyboard | ✓ |
| Swipe gestures | ✓ | with touch, always also a button | ✗ |

Their counterparts, wide and compact on the left, phones on the right:

| Wide and compact | Narrow |
| --- | --- |
| Popover, menu, a select's list | drawer from the bottom |
| Dialog, question | drawer from the bottom |
| Editing in the page that does not fit | drawer from the bottom |
| Sidebar (compact: sheet from the right) | page of its own |
| Settings dialog (wide) | page of sections, each a page |
| Tabs in the header | tabs in the bar at the bottom |
| Toast bottom right | toast above the bar at the bottom |
| Tooltip, keyboard shortcut | reachable another way: shown, in a drawer, on a page |
| A button | a swipe gesture (the button may stay) |

- **A swipe reads touch events** (`touchstart` / `touchend`, one finger),
  not pointer events: iOS cancels the pointer as soon as it takes the move
  for a vertical scroll, even of a region with nothing to scroll, but still
  ends the touch. The region gets `touch-pan-y`. A region that scrolls one
  way sets the other one too (`overflow-x-hidden` next to
  `overflow-y-auto`, which alone makes x `auto`): content sliding in from
  the side would scroll it sideways for a moment and eat the swipe (found
  in zeiteisen, 2026-10-25).
- Input, not layout: a compact screen is a phone turned sideways (touch) or
  a small laptop (mouse). Tooltips and hover follow `hover: hover`, touch
  targets and gestures `pointer: coarse`, never the step.
- Compact screens in landscape keep `env(safe-area-inset-left/right)` (the
  camera and the corners of a phone turned sideways) on header, sheets and
  content. A phone's keyboard covers most of a landscape screen: fields go
  to the top of a sheet or dialog.

### Which group

What the person does picks the group; the group brings the element of each
step.

| Group | Narrow | Compact | Wide |
| --- | --- | --- | --- |
| **View** (tabs) | bar at the bottom | header | header |
| **Editing in the page** | in the page where it fits, else a drawer | in the page where it fits, else a sheet from the right | in the page |
| **Panel** | page of its own | sheet from the right | sidebar |
| **Area** (settings) | page of sections | page of sections | large dialog |
| **Toast** | above the bar | bottom right | bottom right |
| **Expanding** | in the page | in the page | in the page |
| **Popup** | drawer | popover, menu, dialog, question | popover, menu, dialog, question |

Ask in this order; the first yes decides:

1. A main view of equal rank that is used on its own (faltung's animator,
   guide, properties)? **View.**
2. The point of the view, changed often, taking effect at once (faltung's
   formulas)? **Editing in the page.** It fits when it takes at most two
   lines and what it changes stays in sight; else it goes into a drawer
   (narrow) or a sheet from the right (compact), `PageEditor`.
3. Used beside the content, for longer and again and again (zeiteisen's
   groups and notes)? **Panel.**
4. An area of its own with sections, visited rarely, not needing the content
   in sight (the settings)? **Area.**
5. Feedback on something that already happened ("Link copied")? **Toast.**
6. Extra information in its place that should block nothing (the function
   reference inside faltung's editor)? **Expanding.**
7. Anything else, short, once, then back to the content? **Popup**, below.

Where they meet: stays open while the person goes on working in the content
→ panel; closed after one thing → popup. Must be seen together with the main
content → panel; replaces it → view. Changed every time → in the page; now
and then → popup.

### Popups

| Kind | When | Leaving it |
| --- | --- | --- |
| **Menu** (`Popup kind="menu"`, `kind="select"`) | a list of actions, or one choice that closes once picked (`checks`: the picked item carries a tick) | closes |
| **Popover** (`Popup kind="popover"`) | details or small settings of one element, taking effect at once | closes |
| **Dialog** (`Popup kind="dialog"`) | a task with an end: inputs count only with the main button; or reading too long for a popover | runs Cancel, or nothing |
| **Question** (`Popup kind="question"`) | before something that cannot be undone | runs Cancel |

- **Leaving without choosing** (a swipe down, a press outside, Esc, the back
  gesture, the close button): a popup with Cancel runs Cancel, without
  asking; a popup without Cancel does nothing and waits for its buttons, and
  shows no swipe handle (user decision, 2026-10-25). Menus, popovers,
  selects and editors that apply at once lose nothing by closing: closing
  is their Cancel.
- **Undo before questions**: deleting what can be brought back shows a toast
  with "Undo" instead of asking; the question stays for what cannot be
  undone.
- The main button: in a drawer on top, full width, 44px; in a dialog bottom
  right (put it last in `footer` for both). Red only when it destroys
  something, next to Cancel.
- **At most one level on top**: over a panel, a page or the settings a
  popup; over a popup only a dialog or a question (on phones a second
  drawer, stacked). Never three. A press outside or Esc, however long it is
  held, leaves only the one on top, one the app builds itself with Base UI
  included, and also when nothing has the focus.
- Long entries of a menu or a select wrap, in the drawer at least 44px high
  and on the left; the select's own field ends in an ellipsis.
- Popups scroll inside themselves and open at the beginning: a dialog or a
  popover whose first control is out of sight takes the focus itself, a select
  and a menu with `checks` open at the picked item. On phones
  a dialog longer than one screen or with several steps becomes a page of its
  own (`Popup kind="dialog" page`): over everything, a panel's page too, coming
  in from the right, its back arrow, the browser's back ("Back") and Esc run
  Cancel, the buttons at the bottom as in a drawer. Opened over another popup
  it is a second drawer instead, a page would lie under the first; it stays one
  when that closes. In a drawer and on a
  dialog's page the part that scrolls has the focus first, so the arrow keys
  and Page Down scroll a text without controls; the next Tab is the first
  control, on the page Shift and Tab the back arrow. `initialFocus` and a field
  that focuses itself go before that, on every step.
- A dialog's close button stays in its corner while the dialog scrolls.
- Drawers: the content starts 16px under the swipe handle and keeps the
  bottom safe area; buttons 44px.

### Back

On a page of its own the browser's back (its button, the gesture, a mouse's
back key) does what the page's back arrow does, one level at a time: from a
panel's sub view to the panel, from a section of the settings to the list,
then the page closes. A dialog shown as a page runs Cancel; without a Cancel
it stays. A popup over a page (every kind of `Popup`, `PageEditor`'s editor)
is a level, too, and so is a panel's sheet opened from the settings on compact
screens: back leaves it as Esc does and the page under it stays, a
question over a dialog before the dialog. To the browser the app is a single
page, so without this, back left the app while a page filled the screen
(found in zeiteisen, 2026-12-21).

- **Pages and what lies over them.** Beside a sidebar, a sheet or a popup
  over the plain content that content stays in sight and back means the app:
  those get no entry, nor does the settings dialog on wide screens. (Android's
  back closes a drawer anywhere, before it comes to the history: Base UI's
  `CloseWatcher`. Over a page the drawer then takes its entry back like any
  other.) A panel's page that becomes a sheet because the phone is turned
  gives its entry back, and so do the popups over it, unless the settings lie
  under it. A sheet that a page opened later covers has one of its own
  meanwhile: without it back left the app with a page still open under both.
- **Popups a turn builds anew open in the order they were opened** (`useInTurn`
  in `lib/ohmtools/use-back.ts`): Base UI hides what is there from screen
  readers when a modal opens, and all at once they hid each other. A menu
  and a select's list wait, too, or the dialog they were opened in would cover
  them. A dialog that fits the new step as it is comes anew, too, if something
  under it does: the settings or a sheet would else cover it. So does what is
  opened as the page over a sheet closes (a button in the settings that closes
  them and asks a question), and
  what was opened over a dialog that the app's `Suspense` hid until its content
  had loaded. The button or field a popover, a menu or a list hangs on is
  scrolled into sight: the turned phone shows less around it.
- **One history entry per open level**, added while the tap that opened it
  still counts: browsers skip entries added without one. A page open on the
  first render gets its entry with the next tap. So does one opened while the
  browser takes no more entries (Chromium 200 in 10 seconds, Safari 100 in 30). Closed any other way (the
  arrow, Esc, the app), a level takes its entry back, so no back press is
  left that does nothing. That waits until the browser has followed
  a link that closes its page or popup, or the link would be undone. The browser keeps that entry in its list, ahead or
  under an entry the app added meanwhile, also after a reload or in an
  earlier document of the tab. It counts for nothing and is passed over: back
  goes on to what lies under it, forward to the app's entry behind it. With
  none there, forward stays where it was and brings no closed page back.
- **The address stays the app's**, and so does `history.state`: a new entry
  carries whatever is there, and the newest of both moves along when a page
  closes. An app that keeps its state there (`replaceState`) hears nothing of
  the move, no `popstate` and no `hashchange`, as long as it adds its
  listeners after importing the shell (the body of `main.tsx` is late
  enough). Entries the app adds itself are never passed over, and one
  it adds just as a page closes stays the current one, several in a row in
  their order. One case is left open: a jump in the browser's history list over the entries of closed pages
  to the app's entry behind them. They keep the address and state they had, and
  back from there brings those back instead of the newest.
- While the app reloads or is left for another page, the levels that close
  keep their entries: taking one back would cancel the reload (found in
  zeiteisen, 2026-12-21: a restored backup did not show).
- **The keyboard focus** returns to what opened the page, or to the last thing
  focused before it that is still there (the button of a menu, for its item):
  `lib/ohmtools/page-focus.ts`. It never goes to a text field, which would
  open a phone's keyboard, never takes the focus from where the app has put
  it, and shows no ring after a touch. A popup whose field focuses itself gives
  it back the same way. If what opened a popup is gone with the action (an entry
  deleted from its own menu), the focus goes to the control used last in the
  dialog or sheet on top, else to that itself. A page that becomes a sheet, a sidebar
  or a dialog because the phone is turned has not closed; what opened it gets
  the focus when that closes, however often it was turned, or the
  dialog that lies under it. A sidebar gives the focus back, too, if it was
  inside as it closed, and takes it over from the page or the sheet it was. A
  panel nothing has opened (open since the app loaded) gives it to its button
  in the header, the one that was pressed (`aria-pressed`) until then. One
  `Panel` that shows several in turn, told apart by their `storageKey`, gives
  it to what switched it last (found in zeiteisen, 2026-12-23), or if that is
  gone, to what opened it. The button of a
  menu or a popover keeps the focus while the phone is turned. Of several pages
  only the top one is usable, the last dialog, else the page opened last, which
  alone is shown; `AppShell` alone decides
  (dialogs covering each other left two opened at once both dead, found in
  zeiteisen, 2026-12-22).
- After a swipe back, which the browser shows itself
  (`hasUAVisualTransition`), the page is gone at once: a second movement
  would play the same step twice.
- It needs the Navigation API: only that tells the history's entries apart.
  Where it is missing (Safari before 26.2, Firefox before 147), back leaves
  the app as before.

The groups do it by themselves (`Panel`, `Area`, `Popup`, `PageEditor`); a
page an app builds itself passes what its arrow does to
`usePage(open, onBack)`, stands in the shell's page slot and hands the opening
it gets to `Page`; without that two open pages would share the screen:

```tsx
const opening = usePage(open, onBack);
const { page } = useShell().slots;
return open && page && createPortal(
  <Page title={m.help} onBack={onBack} opening={opening}>…</Page>, page);
```

If wide screens show it as something else, it is open on the others only:
`const opening = useOpening(open)` (`lib/ohmtools/use-back.ts`),
`usePage(open && step !== "wide", onBack, opening)` and the same condition
before `createPortal`. Without an opening of its own it would lie over pages
opened after it once an iPad was turned to wide and back.

`useBack` (`lib/ohmtools/use-back.ts`) is for a level
on it, `useBack(open, "sub", onBack)`, and for a drawer or sheet of the app's
own over a page, `useBack(open, "popup", onCancel)`; given `undefined`
instead of a function the level stays.

## Motion

The app moves where state changes, never for decoration.

- **One easing, `cubic-bezier(0.2, 0, 0, 1)`** (fast out, gentle landing),
  at half the usual speed (user decision, 2026-10-25: movement should be
  easy to follow): 560 ms coming in, 400 ms going out
  (`motion.duration-in`, `motion.duration-out`); shadcn's own popups (100 ms)
  take 200 ms. A drawer comes in in 560 ms on its own easing and leaves at
  the speed of the swipe.
- An animation that explains something (faltung's guide building a step: a
  curve mirrored, shifted, an area filling) plays once when its state
  changes, 1–2.5 s, easing in and out so the eye can follow.
- Without a library: the browser's View Transitions where the layout changes
  (a sidebar opening, a phone page coming in), the Web Animations API where
  something only slides in, CSS for the rest.
- Pages and panels come in from the right and go back to the right; content
  that changes in a direction (next week, next day) slides in from that side,
  24–48px, fading in. Only the incoming state moves.
- Picked marks glide (the tab indicator, a picked day); new items fade and
  zoom in a little; a press gives a little (a button moves down 1px, a block
  shrinks), hover lifts a colour a little.
- A live mark may pulse slowly (the now-line's dot). Nothing else loops.
- Scrolling to a place on the view already shown is smooth; jumping to a
  place on another page is instant, and the target is held in place while
  the new page settles (drawings, charts and images that measure themselves
  after mounting move it), for at most a second and only until the user
  scrolls (wheel, touch, pointer).
- A view sliding in sideways inside a scrolling region clips the region
  sideways (`overflow-x: hidden`) while it moves, else a horizontal
  scrollbar flashes; of overlapping slides only the last one releases it.
- A View Transition names its parts (`view-transition-name`) only while it
  runs (`html[data-transition]` set for its duration, the design's
  stylesheet). For a sidebar and for the
  views the page itself has no shot: it stands at once, only the sidebar or
  the content slides (a crossfade of the page's two widths shows every line
  twice), and what stands takes clicks meanwhile. With a shot of the page, or
  with a layer of shots that takes the pointer, every click of that half
  second is lost. The browser paints the shots over everything else, so the
  movement of a sidebar or a view ends as soon as a popup opens; a page's
  does not.
- **`prefers-reduced-motion`: no movement anywhere**, the app's own or
  shadcn's; state changes still show, at once (the rule at the end of
  the design's stylesheet).

## Language

- German and English, following the browser.
- The only switcher: tabs in the settings, the languages named in themselves
  (English, Deutsch). Never in a header.

## Shared components

Everything of the design that more than one app needs lives once, in
[`shadcn/src/`](../shadcn/src/), at the path it takes in an app.

**The element groups.** An app names the group, never the element: each
group renders the right element for the step it runs on ("Elements by
step", "Which group"), with the design's motion and the rule for leaving a
popup. Inside an `AppShell`:

| Group | Component | Narrow | Compact | Wide |
| --- | --- | --- | --- | --- |
| View | `Views` (tabs), `ViewControls` (the view's own controls; `narrow`: those only phones need) | bar at the bottom | header | header |
| Editing in the page | `PageEditor` | in the page where it `fits`, else a drawer | in the page where it `fits`, else a sheet from the right | in the page |
| Panel | `Panel` with `usePanels()` | page of its own | sheet from the right over the content | sidebar beside the content |
| Area | `Area` with `useArea()` | page of sections | page of sections | large dialog |
| Toast | `toast()` (`lib/ohmtools/toast.ts`) | above the bar | bottom right | bottom right |
| Expanding | `Expand` | in the page | in the page | in the page |
| Popup | `Popup` with `kind` `menu`, `select`, `popover`, `dialog` or `question` (rows: `PopupItem`, `PopupGroup`, `PopupSeparator`) | drawer | the `kind`'s popup | the `kind`'s popup |

```tsx
<AppShell title="Faltung" brand={<Brand />} actions={<SettingsButton />}>
  <Views value={view} onValueChange={setView} items={VIEWS} label={m.views} />
  <PageEditor title={m.functions} editLabel={m.edit} summary={<Summary />}>…</PageEditor>
  <Panel open={panels.isOpen("notes")} onClose={() => panels.hide("notes")} title={m.notes}
    storageKey="faltung:width-notes">…</Panel>
  <Area state={settings} title={m.settings} sections={SECTIONS} />
  <Popup kind="menu" trigger={<Button variant="outline">{m.example}</Button>} title={m.examples} checks>
    <PopupItem checked onSelect={…}>{m.rectangle}</PopupItem>
  </Popup>
  <Popup kind="question" open={…} onOpenChange={…} title={m.delete_q} action={m.delete}
    destructive cancel={m.cancel} onAction={…} />
</AppShell>
```

A panel's sub view (zeiteisen's category of the groups) passes `onBack` to
`Panel`: its back arrow shows on every step and returns to the panel's main
view; the close button stays from compact on. The sub view opens at its
beginning, and the main view is back where it was scrolled to. If the
control used last goes with the view, the panel's content takes the focus:
the arrow keys scroll it, the next Tab is its first control.
`initialFocus={false}` leaves
the focus of the compact sheet to the panel's content (a text area opened by
a shortcut).

**Panel widths and two panels.** On wide screens the person sets a
sidebar's width: they drag its left edge (the line), or focus the edge and
use the arrow keys (16px, 64px with Shift), Home and End; a double click
returns it to the panel's own width. The width stays on this device, in
localStorage under the panel's `storageKey` (the app's own prefix, one key
per panel), and is never shared. The code only bounds it:
`Panel width={{ min: 300, max: 520, initial: 340 }}` gives the range and
where it starts (`initial`, else 340 within the range; without `width`
280–480 from 340). The sidebar takes at most half the window, so the
content keeps the other half: where two columns or a narrower window leave
less room, the columns give way down to their `min`, and dragging stops
there: made wider, a column takes the room from the other one, whose width
stays remembered. The edge is an 8px strip inside the column over the line (16px for a
finger, `pointer: coarse`), a 2px `ring` line while hovered, focused or
dragged, clear of the content's scrollbar; `role="separator"` with the
width as its value, named by `resizeLabel`. On compact screens the sheet takes `initial` from 380px on
(never wider than the screen less 2rem) and is not resized; on phones a
panel is a page and the width does not count.

**Open state.** `usePanels()` (`lib/ohmtools/open-state.ts`) holds which of an app's panels are open and
moves the change the design's way. It keeps one open, the one opened last:
opening another replaces it (on phones the new page comes in from the
right, back closes it, there is never a second page under it). With
`max: 2` it keeps up to two open side by side from 100rem
(`TWO_PANELS_QUERY`, wide and 1600px), each a column of its own with the
line on its left, the newer one on the right; opening a third closes the
one opened first. When the window narrows, the panel opened last stays and
the others close; they do not come back when it widens again. Several calls
in one handler count one after the other. `show`,
`hide`, `toggle` and `hideAll` take `{ also, motion }` (`Change` in
`lib/ohmtools/motion.ts`): `also` changes more inside the same transition
(it runs even when the open state stays as it is),
`motion: false` changes at once (while rendering, or for a shortcut that
focuses what it opens). `useArea()`, from the same file, takes the same;
the file holds no component, so an app can keep the state in its first load
and load what the groups show later.

```tsx
const panels = usePanels<"measure" | "map">({ initial: ["measure"], max: 2 });
<Panel open={panels.isOpen("measure")} onClose={() => panels.hide("measure")} title={m.measure}
  storageKey="bandkante:width-measure" width={{ min: 280, max: 560, initial: 340 }}>…</Panel>
<Panel open={panels.isOpen("map")} onClose={() => panels.hide("map")} title={m.map}
  storageKey="bandkante:width-map" width={{ min: 300, max: 560, initial: 360 }}>…</Panel>
```

`isOpen(key)` is for a `Panel`'s `open`: of two panels opened at once it is
true for the newer one a moment later, so that it is built to the right of the
other. A toggle in the header asks `panels.open.includes(key)`. Two panels
built anew together (a `key` around them that changes, a shell that loads
late) stand in the order the app lists them: there the app gives each a `key`
and sorts all of them, the closed ones too, by `panels.open.indexOf(key)`
(found in bandkante, 2026-12-24). Rendered only while open, a sheet would
neither slide in nor out.

**An area at a section.** `useArea().showSection(key)` opens the area at one
section, for a button outside the area that leads to it ("Constants
changed" opening the constants): the dialog with that section selected and
focused on wide screens; on phones and compact screens that section's page,
whose back arrow leads to the list of sections (back again closes the area,
as always; the browser's back does the same). An area already open goes to
that section. `show()` opens it as it was. `Area` takes the whole state
(`state={settings}`) and tells it where the person goes, so `section` is the
section last chosen or worked in, and a turned phone or iPad keeps it (the
list has none, nor has the section the dialog shows first until something in
it is focused or pressed).

**What is typed stays.** When a turned phone or iPad shows a panel, a section
of the settings, a popover, a dialog or an editor in another element, its
content goes along as it is (`Kept` in `kept.tsx`): fields the app does not
control, the content's own state, the focus and the scroll position. It
stands in elements without a box of their own (`display: contents`). So a
gap or a padding from `className` reaches it, a selector for direct children
(`divide-y`, `*:`) does not: that goes on an element inside the content. A
frame or a video in it loads anew. A handler of the capture
phase (`onClickCapture`) around a group hears what happens in its content once
more than one that waits for the event to bubble. A `PageEditor` keeps what was typed in the
page for its editor, which opens only with its button, also after a turn to
wide screens and back. Content closed is gone, as ever, and so is the content
of a question that has to come anew in front of something a turn has built
under it: what is typed there the app holds itself.

`AppShell` is the app shell of "App shell": one viewport tall, the header
(brand left, actions right, the views between them from compact on, in a
second row where one does not hold them), the content, the wide sidebar,
the bar at the bottom on phones, pages of their own over everything (the
rest inert under them, the browser's back closing them, "Back"), the
toaster (its region named by `toasterLabel`) and the colour scheme. The
groups place themselves into it. Which popup `kind` fits is the person's
task ("Popups"); the step is never the app's business, except where content
itself changes with the width (`useStep()`).

**Underneath**, for what the groups do not cover: `components/ui/`, shadcn's
components with the hand-edits below (zeiteisen's; `dropdown-menu` and
`tooltip`, which zeiteisen does not use, from shadcn's output with the same
hand-edits); the step-switching popups `ResponsiveDialog`,
`ResponsiveAlertDialog`, `ResponsivePopover`, `ResponsiveMenu`,
`ResponsiveSelect` on `PhoneDrawer`, `EditorSheet`, `PanelSheet`, `Kept`,
`PanelHeader`, `Page` (a page of its own: header with back arrow, Esc,
focus), `SettingsDialog`, `SettingsPage`, `LanguageTabs`,
`BottomBar`, `AppToaster`, `ThemeProvider`, `GitHubLink`; and in
`lib/ohmtools/` `steps.ts` (the step queries, `useStep()`, `useMedia()`),
`motion.ts` (the easing, view transitions, `slideIn`, `withoutMotion`,
`easeInOut`), `use-back.ts` on `page-history.ts` (the browser's back on a
page, "Back"), `page-focus.ts` (the focus after a page, "Back", and Esc) and
`bottom-bar-height.ts` and `header-row.ts` (when the views take a second row). Texts come in as props
(`closeLabel`, `backLabel`, `toasterLabel`, titles), in the app's language.

**The stylesheet** `styles/ohmtools.css` (generated from `tokens/`) holds
all of the design's CSS: Tailwind, shadcn, the fonts, the theme, the step
variants, `popup-glass` (the frosted ground of every popup; inside it
`border`, `input`, `secondary`, `muted`, `accent`, `muted-foreground`,
`destructive` and, in light mode, `warning` are its own, so that they show
and read on the glass), the view transitions
(`panel`, `forward`, `back`, `view-next`, `view-previous`) and the
reduced-motion rule, which also stills view transitions an app starts
itself. An app's
`src/index.css` imports it and adds only its own
([`shadcn/index.css`](../shadcn/index.css)).

An app copies all of it with `npx --yes --allow-git=root github:ohmtools/design add <name>…`
(`--all`, `list`), which also copies what a file imports and names the npm
packages still to install; the app brings `@/lib/utils` (`cn`) from
`shadcn init` and React 19.2 or later (`useEffectEvent`). A copy starts with a
marker naming its source and is never edited in the app: `ohmtools-design
check` fails when it differs, and a change goes into the design first, for
every app. Apps leave the copies out of their formatter.

The hand-edits to shadcn's components: [`shadcn/NOTES.md`](../shadcn/NOTES.md).

## Accessibility and checks

- Real buttons, links and labels; icon-only buttons named; what a colour or a
  position says is also written (the kind in the block) or `sr-only` (a
  block's day and time).
- Respect `prefers-reduced-motion` (see "Motion").
- Check every visible change at 360px and 400px wide (phones), on a phone
  turned sideways (844 × 390), on an iPad upright (834 × 1194) and at 1440px
  (desktop), in German and English, in light and dark mode.
- Check motion in the browser, not in the code (Playwright with Chromium):
  after each interaction `document.getAnimations()` lists what moves (empty:
  nothing does); sample a slide on every animation frame (horizontal
  overflow of the region and the document, opacity, transform) and its end
  state (opacity 1, no transform, no inline style left behind), also after
  fast repeated clicks; with `reducedMotion: "reduce"` no animation runs
  longer than 1ms and no View Transition starts.
- Documents: look at the PDF as an image (`pdftoppm -r 300`, cropped to the
  running head, a task head, a figure), in both versions (Angabe and
  Lösung).
