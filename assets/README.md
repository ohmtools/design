# Icons, link previews and the logo

The measurements behind "Logo and icons" in [`DESIGN.md`](../DESIGN.md).

## The glyph

Template: [`app-icon.svg`](app-icon.svg), 512 × 512, without a backdrop.

- One centred subject without text, built from rounded geometric shapes with
  even strokes, in few planes that overlap, inside a circle of 40 % radius
  around the centre (what Android crops to).
- **Family trait**: a line in the ink that ends in a round terminal (radius 30)
  in the red. One per glyph, and no other red.
- **Shadow**: the shapes once more in black, 8 lower, at 32 % (14 % on light
  grounds). No gloss, no metal, no outline.
- **Colours** are light gradients from top to bottom, the ink's over the whole
  glyph (y 96 to 416), a colour's over its own shape:

  |                        | Top       | Bottom    |
  | ---------------------- | --------- | --------- |
  | ink on dark grounds    | `#FFFFFF` | `#DBDBDB` |
  | ink on light grounds   | `#333333` | `#0A0A0A` |
  | a part that steps back | `#B4B4B4` | `#8F8F8F` |
  | red                    | `#F04444` | `#C81E1E` |
  | orange                 | `#FB923C` | `#EA580C` |
  | blue                   | `#4C8DF6` | `#1D4ED8` |
  | violet                 | `#9166F8` | `#6D28D9` |

## Files of an app

| File                                          | What                                                                                                                     |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| in the app and on web pages                   | the glyph alone, cropped to it, the ink in the text colour                                                               |
| `favicon.svg`, `icon-192.png`, `icon-512.png` | cropped, in the white ink, without its shadow, with a black halo of 14 around the ink, so it shows on light grounds, too |
| `apple-touch-icon.png`, 180 × 180             | on a vertical gradient from `#313131` to `#141414`, full-bleed and square: iOS rounds it and paints transparency black   |
| `icon-maskable-512.png`                       | on flat `#1F1F1F`, full-bleed: Android crops it                                                                          |
| `icon-monochrome-512.png`                     | white on transparency, without its shadow, each colour at an opacity that follows its lightness: Android tints it        |

`theme_color` and `background_color` in the web app manifest are `#000000`.

## Pictures

- **Link preview** (Open Graph), 1200 × 630, PNG under 300 KB (WhatsApp takes
  nothing bigger): black, an 8px `#DC2626` bar along the top, the glyph and the
  app's name in Geist semibold, a tagline, secondary text in `#A3A3A3`, an
  illustration in the dark theme's colours. German only: a URL has one card.
- **Social preview** (GitHub, 1280 × 640, uploaded by hand): the link preview
  centred on it, ground and bar full width, the repository's address under the
  tagline.
- **Banner** (head of a README, 1280 × 400 at twice the size): the same as a
  card with corners of 24 and a 2px `border`, one per colour scheme in a
  `<picture>`, glyph and name top left, the illustration on the right half, in
  the README's language.

## The OhmTools logo

In [`logo/`](logo/). The apps keep their own logos.

- **Mark** (`mark-on-*.svg`): an omega as one 40px stroke with a terminal at
  each foot, the left one in the ink, the right one red. It is a resistor: on
  its arc three bands as wide as the stroke, 20° each, blue at -40°, violet at
  the top, orange at 40°, their gradients over one shared span (y 116 to 200).
- **Wordmark** (`wordmark-on-*.svg`): the mark, then "Ohm" in Geist bold and
  "Tools" in Geist light, both in the ink, as paths.
- **Icon** (`icon.svg`, `avatar-512.png`): the mark on Apple's backdrop, only
  where a picture must fill a square.
- **Favicon, social preview and banner** as above; the pictures without an
  illustration: the mark large, beside it name, tagline and secondary line.
