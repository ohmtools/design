# App icons, favicons, link previews and the logo's files

The measurements behind "Logo and icons" in [`DESIGN.md`](../DESIGN.md).

## App icon, favicon, link preview

Flat, in the theme's colours: no gradients, no metal.

- **App icon** ([`assets/app-icon.svg`](../assets/app-icon.svg) as template):
  512 × 512, a squircle backdrop (`rx` 112) in OLED black `#000000` with a
  1.5px white rim at 12 % opacity. The glyph is drawn flat in white
  `#FAFAFA`, the dark face `#0A0A0A`, the red accent `#DC2626` and the data
  colours' borders as dark mode has them (orange `#F97316`, …), shapes
  rounded like the UI (`rx` 12 at this size), and stays inside the maskable
  safe zone: a circle of 40 % radius around the centre.
- **Favicon**: the glyph alone, no backdrop (`viewBox` cropped to it), with a
  black halo behind white parts so they show on light tab strips.
- PNGs rendered from the SVG: `apple-touch-icon.png` 180 × 180 full-bleed
  (square backdrop, no rim: iOS rounds the corners itself and paints
  transparency black; iOS reads only this `<link>`, never the manifest),
  `icon-192.png` and `icon-512.png` as drawn, `icon-maskable-512.png`
  full-bleed (Android crops it to its own shape).
- Web app manifest: `theme_color` and `background_color` `#000000` (the
  splash screen is the dark ground).
- **Link preview** (Open Graph image): 1200 × 630 PNG under 300 KB (WhatsApp
  takes no SVG and nothing bigger), OLED black, an 8px `#DC2626` bar along
  the top edge, the favicon glyph and the app name in Geist semibold
  `#FAFAFA`, the tagline in `#FAFAFA`, secondary text in `#A3A3A3`, an
  illustration in the dark theme's colours (blocks with data-colour fills and
  borders, `#1F1F1F` lines). German only: a URL has one card, it cannot
  follow the viewer's language.

## ohmtools logo

The organisation's own sign, in [`assets/logo/`](../assets/logo/); the apps
keep their own icons.

- **The mark**: an omega drawn as one 40px stroke (at 512) with a terminal
  at each foot, the left one in the ink, the right one `accent-red`. Ink is
  `#FAFAFA` on dark grounds, `#0A0A0A` on light ones
  (`mark-on-dark.svg`, `mark-on-light.svg`).
- **The wordmark**: the mark, then "OhmTools" (that spelling), "Ohm" in Geist
  bold and "Tools" in Geist light, both in the ink; never red, never another
  weight (`wordmark-on-dark.svg`, `wordmark-on-light.svg`, the text as
  paths).
- **The icon** (`icon.svg`, `avatar-512.png` full-bleed for GitHub): the app
  icon template with the mark on a circuit board in `#333333`: a capacitor,
  a switch, a series resistor and a wiper that makes the omega a
  potentiometer. Every line ends at a terminal of the omega or at a pad, and
  none crosses the omega. The drawing sits halfway between the omega
  centred and the whole drawing centred. The circuit belongs to the icon
  only.
- **Favicon** (`favicon.svg`): the mark alone with a black halo.
- **Social preview** (`social-preview.png`, 1280 × 640, GitHub's size): the
  link preview rules above with the icon, "OhmTools" as in the wordmark, the
  tagline and `github.com/ohmtools` in `#A3A3A3`.
- Never recoloured, outlined, rotated or set in another font.
