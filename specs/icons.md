# App icons, favicons, link previews and the logo's files

The measurements behind "Logo and icons" in [`DESIGN.md`](../DESIGN.md).

## App icon, favicon, link preview

A logo is one glyph. The app, the web page and every platform show the same
glyph; what changes is the ground under it.

- **Glyph** ([`assets/app-icon.svg`](../assets/app-icon.svg) as template):
  drawn on 512 × 512 without a backdrop, shapes rounded like the UI. It
  mixes what the three platforms ask for, so that it stands out on none: one
  simple, centred subject with no text (Apple), built from geometric shapes
  with even stroke weights (Material), in few planes that overlap, lit from
  above (Fluent). It stays inside the maskable safe zone, a circle of 40 %
  radius around the centre.
- **Family trait**: a line in the ink that ends in a round terminal
  (radius 30) in the red, as the omega's right foot does. One red terminal
  per glyph, and no other red.
- **Colours**, each a light gradient from top to bottom:

  | | top | bottom |
  | --- | --- | --- |
  | ink on dark grounds | `#FFFFFF` | `#DBDBDB` |
  | ink on light grounds | `#333333` | `#0A0A0A` |
  | red, around `accent-red` | `#F04444` | `#C81E1E` |
  | orange | `#FB923C` | `#EA580C` |
  | blue | `#4C8DF6` | `#1D4ED8` |
  | violet | `#9166F8` | `#6D28D9` |

  The ink's gradient runs over the whole glyph (y 96 to 416), a colour's
  over its own shape. A part that steps back is grey (`#B4B4B4` to
  `#8F8F8F`). No app owns a colour.
- **Shadow**: the shapes once more in black, 8 lower, at 32 % (14 % on
  light grounds). Nothing else: no gloss, no metal, no outline.
- **Without a backdrop** (in the app, on a web page): the glyph alone,
  cropped to it, its ink following the ground (in the app the text colour).
  Never a plate behind it.
- **Favicon** (`favicon.svg`) and the manifest's `any` icons
  (`icon-192.png`, `icon-512.png`, which Windows and desktop browsers show
  on a ground of their own): the glyph cropped to it, in the white ink,
  without its shadow, with a black halo 14 around the ink so it
  shows on light grounds too.
- **Apple** (`apple-touch-icon.png`, 180 × 180): the glyph on the backdrop
  of Apple's dark icons, a vertical gradient from `#313131` at the top to
  `#141414` at the bottom. Full-bleed and square, no rim: iOS rounds the
  corners itself and paints transparency black. iOS reads only this
  `<link>`, never the manifest, and takes one image for light and dark mode.
- **Android** (`icon-maskable-512.png`, `purpose: maskable`): the glyph on
  the dark Material surface, flat `#1F1F1F` (the theme's `secondary` in dark
  mode). Full-bleed: Android crops it to its own shape.
- **Android, themed** (`icon-monochrome-512.png`, `purpose: monochrome`):
  the glyph in white on transparency, without its shadow, the ink opaque and
  each colour at an opacity that follows its lightness. Android tints it
  with the wallpaper's colour where it shows themed icons.
- Web app manifest: `theme_color` and `background_color` `#000000` (the
  splash screen is the dark ground).
- **Link preview** (Open Graph image): 1200 × 630 PNG under 300 KB (WhatsApp
  takes no SVG and nothing bigger), OLED black, an 8px `#DC2626` bar along
  the top edge, the glyph and the app name in Geist semibold
  `#FAFAFA`, the tagline in `#FAFAFA`, secondary text in `#A3A3A3`, an
  illustration in the dark theme's colours (blocks with data-colour fills and
  borders, `#1F1F1F` lines). German only: a URL has one card, it cannot
  follow the viewer's language.
- **Social preview** (GitHub, 1280 × 640, uploaded by hand in the
  repository settings): the link preview centred on it, the ground and the
  red bar full width, the repository (`github.com/ohmtools/…`) in
  `#A3A3A3` under the tagline.
- **Banner** (the header of a repository's `README.md`, 1280 × 400 drawn at
  twice the size): the link preview as a card of its own, corners rounded
  (24) with a 2px border in the theme's `border`, one per colour scheme
  (`banner-dark.png`, `banner-light.png` in a `<picture>`): on the light one
  the ground, text and illustration take the light theme's colours and the
  glyph its ink for light grounds. The glyph and name in the top left, the
  tagline in two lines, one line of secondary text, the illustration on the
  right half. In the README's language.

## OhmTools logo

The organisation's own sign, in [`assets/logo/`](../assets/logo/); the apps
keep their own logos.

- **The mark** (`mark-on-dark.svg`, `mark-on-light.svg`): the logo, a glyph
  as above. An omega drawn as one 40px stroke (at 512) with a terminal at
  each foot, the left one in the ink, the right one the red. The omega is a
  resistor: on its arc three colour bands as wide as the stroke, 20° each,
  blue at -40°, violet at the top, orange at 40°. Their gradients do not run
  over each band's own shape but share one span, y 116 to 200. Nothing else:
  no circuit around it.
- **The wordmark**: the mark, then "OhmTools" (that spelling), "Ohm" in Geist
  bold and "Tools" in Geist light, both in the ink; never red, never another
  weight (`wordmark-on-dark.svg`, `wordmark-on-light.svg`, the text as
  paths).
- **The icon** (`icon.svg`, rendered to `avatar-512.png` for GitHub): the
  mark on the backdrop of Apple's dark icons, full-bleed. Only where a
  picture must fill a square; everywhere else the mark stands without a
  backdrop.
- **Favicon** (`favicon.svg`): the mark without its shadow, with a black
  halo.
- **Social preview** (`social-preview.png`) and **banner**
  (`banner-dark.png`, `banner-light.png`, in this repository's README;
  `banner-dark.en.png`, `banner-light.en.png` in the English one): as above
  with the mark and "OhmTools" as in the wordmark, but without an
  illustration: the mark large, beside it the name, the tagline and the
  secondary line, centred as a group. No app in it.
- Never recoloured, outlined, rotated or set in another font.
