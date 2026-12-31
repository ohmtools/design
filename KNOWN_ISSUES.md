# Known issues

Rare, harmless cases that are left on purpose: mending them would cost more code
than they are worth. Do not report or mend them again, unless one turns out to
be more frequent or worse than it says here. The commit tells the reasons and
how it was mended before. An entry goes when its case is gone; open tasks do not
belong here.

All but the last section are about `solid/`.

## Toasts

- Three toasts at once with text at 200 % are higher than a phone, and several
  cover the upper part of a drawer. (`c948b43`)
- On phones and tablets a message at the bottom centre lies over a toast of the
  corner for its few seconds. (`c948b43`)
- Safari before 26 and Firefox before 147 place toasts over a bar with one row,
  not over a higher bar or a drawer. (`c948b43`)
- F6 does not lead to a message at the top or the bottom centre. (`c648779`)
- F6, or "Undo" pressed with the mouse, while a popover is open: after the way
  back from the toast the focus is on nothing. (`1d14710`)
- The message that a part of the app is missing stays, though the part has come
  after all. (`9979914`)
- If the file with the toasts itself does not load, nothing says so.
  (`ab744f6`)

## Popups and drawers

- A menu opened by a key before its code is there has the focus on itself, not
  on an entry. (`b4ac3ea`)
- A drawer stays where it was pulled to if the element under the finger is
  replaced meanwhile, until the next touch. (`3b89242`)
- Shift+Tab leads from a drawer's first control to the button it opened from.
  (`eddcb2e`)
- Under a menu that was open before the phone was turned the page can be reached
  by Tab or a screen reader. (`eddcb2e`)
- A popup scrolled away from the control used last goes back to it as the phone
  is turned or the on-screen keyboard goes. (`71d5be5`)
- A popover opened on a phone stays open after a turn though Tab has left it.
  (`fd24a6a`)
- Two buttons pressed before the code of their popups is there open both, one
  over the other. Esc closes them in turn. (`c61a847`)
- A `PopupSelect` without options opens an empty strip of 8px: an app disables
  it then. (`c7f7156`)

## Back and focus

- Back several times without a press between leaves the app if a level stayed
  open on the way: a page whose `onBack` goes several steps, or one that asks
  before it closes. (`01762ce`)
- If the very first press in an app removes its own button and opens a page, the
  focus is on nothing once that page closes. (`11401f4`)

## Back and PageEditor

No app is concerned today. Look at these again once one adds entries to the
history or uses `PageEditor`.

- Back leaves the wrong page or popup where the app adds an entry of its own to
  the history while a page is open. (`f07bc83`)
- An editor under a page that has opened over it can only be left by Esc or
  back. (`7b2aa76`)
- An editor that changes its place can lose the focus. (`98fc7a0`)

## React (`shadcn/`)

- If the whole `AppShell` crashes while something is open, back does nothing
  once for each open level. (`92e905d`)
- A second finger on the edge of a panel that is being dragged makes the panel
  jump, and the drag ends as that finger is lifted. (`9a6443e`)
