# Design system

The look follows an architectural drawing set: calm paper, thin lines, title blocks, one strong accent. Decoration that carries no information is left out.

## Colours

The brand colours were read from the public website of KADesigns on 27 December 2026: red `#BE1E2D`, black `#1E1C1B`, dark grey `#414142`, and the light tones `#F2F0EC`, `#F7F7F7`, `#D0D2D3`, `#9A9590`. The company has not supplied a brand manual. Everything else in the table is a choice of this academy, not an official KAD palette.

All values are in `src/styles/tokens.css` for light, dark and strong contrast. Pages never use a colour code directly.

| Token | Use |
|---|---|
| `--bg`, `--surface`, `--surface-2`, `--surface-3` | Page, cards, quiet areas |
| `--ink`, `--on-ink` | Main button, next step on Home |
| `--text`, `--text-2`, `--text-3` | Main, secondary and small text, each at least 4.5:1 on its background |
| `--line`, `--line-2`, `--control-line` | Dividers, borders of cards, borders of fields (at least 3:1) |
| `--brand`, `--brand-2`, `--brand-soft`, `--brand-text` | Accent: corner of a title block, active page, underline of links. Not for success or error |
| `--ok`, `--warn`, `--danger`, `--info` and their `-soft` tones | State, always with an icon and words |
| `--c1` … `--c5` | Chart series, in this order. Checked for colour-blind readers |
| `--seq-0` … `--seq-4` | Heat map, five steps of one colour |

## Type

English and all numbers use Plus Jakarta Sans. Arabic uses IBM Plex Sans Arabic: 400 for reading, 500 for navigation, 600 for labels and buttons, 700 for headings. The browser loads only the weights that a page uses. Both are served from the academy itself under the SIL Open Font License.

| | Desktop | Phone |
|---|---|---|
| Welcome title | 40 px (Arabic 38) | 28 px |
| Page title | 30 px | 24 px |
| Section | 22 px | 20 px |
| Card title | 18 px | 17 px |
| Text | 16 px, long text 17 px | 16 px, long text 17 px |
| Secondary text | 15 px | 15 px |
| Labels and dates | 13.5 px | 13.5 px |

Line height is 1.6 in English (1.7 in long text) and 1.85 in Arabic (1.95 in long text). "Large text" in Settings enlarges everything by an eighth. Arabic text never has letter spacing. Latin terms inside Arabic keep their own letterforms, and `bdi` or `.ltr` protects codes, file names and addresses.

## Space and shape

Spacing follows a 4 px grid (`--s1` … `--s16`). Corners are 3, 6 and 10 px. Shadows appear only on things that float: menus, dialogs, short messages. Reading columns stop at about 70 characters.

## Movement

140 ms for buttons, 200 ms for menus, 260 ms for dialogs. Nothing moves when the device or the person asks for less motion. No movement is needed to understand anything.

## Building blocks

All are functions in `src/ui/components.mjs` that return HTML. Use them instead of new markup.

| Group | Functions |
|---|---|
| Actions | `button`, `iconButton`, `linkButton`, `textLink`, `external`, `segments`, `toggle`, `chips` |
| Forms | `field`, `input`, `textarea`, `select`, `check`, `searchBox`, `fieldError` |
| Help | `helpLink`: a link to the answer in Help that belongs to the page |
| Structure | `pageHead`, `section`, `tabs`, `table`, `pager`, `row`, `rows`, `ticks` |
| State | `alert`, `empty`, `skeleton`, `toast`, `tag`, `meta`, `bar`, `progressLine`, `levelBar` |
| Windows | `openDialog`, `confirmDialog`, `closeDialog` |
| Charts (`charts.mjs`) | `hbars`, `columns`, `lines`, `radar`, `heat`, `stats`. Each has a text alternative, and time charts also open as a table |

Charts are drawn for the width of the screen, so their text stays readable on a phone.

Icons come from Lucide in one file, `public/assets/icons.svg`. The build stops when an icon is missing. Emojis are not used.

## Patterns

- **Title block.** Lessons, academies and simulations open with a drawing-style block: code, title, facts in cells, red corner.
- **One next step.** Home shows one main action and the reason for it. Everything else is quieter.
- **Honest empty states.** An empty page says what will appear there and offers the first step. Zeros are not shown as achievements.
- **State in words.** A colour is always joined by text or an icon.
- **Tables on phones** scroll inside their own frame. The page itself never scrolls sideways from 320 px on.

## Right to left

Layout uses logical properties (`margin-inline-start`, `inset-inline-end`), so there is one style sheet for both directions. Only arrows and chart axes are mirrored in code.

## Accessibility

Targets are at least 44 px for main controls and 24 px for small ones. Focus is always visible. Every field has a label and errors are linked to it. The automatic rules of axe-core run on every page in four combinations of language, theme and size (`npm run test:e2e`). This is a test, not a certificate of conformity.
