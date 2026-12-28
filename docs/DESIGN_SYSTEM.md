# Design system

The academy looks like a small town at night that its learners build: night blue, white light, twelve clear colours, and drawings made of the same blocks. Every drawing says something: a building shows how far a course is, a staircase a track, a district a specialization.

## Colours

**What belongs to KADesigns.** Only the logo and its red `#BE1E2D`. The company website calls it "Brand Red"; it was read there on 28 December 2026. The logo is drawn from the shapes of the website: letters in white or in the dark ink of the academy, the corner always in brand red. The company has not supplied a brand manual.

**What is a proposal of this academy.** Night blue, the twelve course colours, gold and all functional colours. They are not an official KAD palette, and the company can change them in two files.

| Where | What |
|---|---|
| `src/styles/tokens.css` | Surfaces, text, lines, brand, night, states, charts, for light, dark and strong contrast |
| `src/ui/hues.mjs` | The colour family of every course: button and text, panel, pastel for dark surfaces, and the sides of its building |

| Token | Use |
|---|---|
| `--bg`, `--surface`, `--surface-2`, `--surface-3` | Page, cards, quiet areas |
| `--night` … `--night-3`, `--on-night` | Menu, start area of Home, player, specializations |
| `--text`, `--text-2`, `--text-3` | Main, secondary and small text, each at least 4.5:1 on its background |
| `--line`, `--line-2`, `--control-line` | Dividers, borders of cards, borders of fields (at least 3:1) |
| `--a`, `--a2`, `--a3`, `--ad`, `--p`, `--po` | The colour of the course on screen. `hueStyle(id)` sets them on a wrapper with the class `hue` |
| `--a-text`, `--a-soft`, `--a-line` | Text, quiet area and border in that colour, calculated for each theme |
| `--brand`, `--corner` | Red corner, the button that continues, active page. Not for success or error |
| `--ok`, `--warn`, `--danger`, `--info` and their `-soft` tones | State, always with an icon and words |
| `--gold` | Certificates and points |
| `--c1` … `--c5`, `--seq-0` … `--seq-4` | Chart series in this order, checked for colour-blind readers, and the five steps of a heat map |

| Course | Colour | Course | Colour |
|---|---|---|---|
| Soft skills | pink `#CE2D87` | Project management | orange `#C34B01` |
| Leadership | red `#D63139` | Data | green-blue `#068076` |
| Digital transformation | blue `#166CE5` | Cybersecurity | sea blue `#0277B0` |
| AI essentials | violet `#9549E1` | Business and client | green `#058255` |
| AI for engineering | indigo `#655DED` | Innovation | amber `#F9AD26`, text `#9D6604` |
| Professional practice | petrol `#017D93` | Onboarding | leaf green `#36820D` |

A colour never carries a meaning alone. The name, code and symbol of the course always stand next to it.

## Type

| | Typeface |
|---|---|
| English and all numbers | Plus Jakarta Sans |
| Arabic headings, menus, buttons, labels | Alexandria, a geometric typeface that fits Jakarta |
| Long Arabic text | IBM Plex Sans Arabic, easier to read in paragraphs |

All three are served from the academy itself under the SIL Open Font License. The browser loads only the files that a page uses.

| | Desktop | Phone |
|---|---|---|
| Welcome and Home title | 44 px (Arabic 40) | 30 px (Arabic 28) |
| Page title | 32 px (Arabic 30) | 25 px (Arabic 24) |
| Section | 23 px (Arabic 22) | 20 px |
| Card title | 18 px | 17 px |
| Text | 16 px, long text 17 px | 16 px, long text 17 px |
| Secondary text | 15 px | 15 px |
| Labels and dates | 13.5 px | 13.5 px |

Line height is 1.6 in English (1.7 in long text) and 1.8 in Arabic (1.95 in long text). "Large text" in Settings enlarges everything by an eighth. Arabic text never has letter spacing. Latin terms inside Arabic keep their own letterforms, and `bdi` or `.ltr` protects codes, file names and addresses.

## Space and shape

Spacing follows a 4 px grid (`--s1` … `--s16`). Corners are 6, 11, 18 and 26 px. Cards have one soft shadow in the light theme and a line instead of it in the dark theme. Reading columns stop at about 70 characters.

## Movement and sound

140 ms for buttons, 220 ms for cards and menus, 320 ms for dialogs and screens of the player. Buildings rise floor by floor when they appear. A certificate brings confetti once. Nothing moves when the device or the person asks for less motion, and no movement is needed to understand anything.

Sounds are short tones that the browser calculates (`src/ui/sound.mjs`): right, wrong, finished, certificate. They answer something that the person did. A button at the top of the page switches them off, and nothing is said by sound alone.

## Drawings

| Module | Draws |
|---|---|
| `iso.mjs` | `buildingSvg(course, {…})`, `town`, `stairsSvg`, `plates` (the cover of a lesson), `layers`. Parts that are not built yet appear as glass |
| `cards.mjs` | `courseCard`, `trackCard`, `lessonTile`, `videoCard`, `specCard`, `ring` |
| `cert.mjs` | `certificateSvg(award, options)`: one picture for screen, print, PNG and PDF, in Arabic or English |
| `cert-files.mjs`, `qr.mjs` | PNG and PDF made on the device, QR code |
| `celebrate.mjs` | The window that shows a new certificate, and the confetti |
| `brand.mjs` | The KAD logo |

Each of the twelve buildings has its own shape and red sign. A video has a drawn cover with the symbol of its lesson, because a picture from YouTube would send data before anybody presses Play.

## Certificates

| | Format | Shows |
|---|---|---|
| Track, course, leadership library | A4 landscape | Name, title, skills, lessons, hours, result, date, number, building or staircase in the colour of the course |
| Specialization | A3 landscape | The same, and the night district of its buildings with one card for every completed course |

Rules: the text comes from the record only. The line at the bottom says who issued the certificate and that it is no external accreditation. A certificate that is not earned yet appears with the word SAMPLE and without a name. A place for signatures is optional.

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
| Drawings and cards | See the table above |
| Charts (`charts.mjs`) | `hbars`, `columns`, `lines`, `radar`, `heat`, `stats`. Each has a text alternative, and time charts also open as a table |

Charts are drawn for the width of the screen, so their text stays readable on a phone.

Icons come from Lucide in one file, `public/assets/icons.svg`. The build stops when an icon is missing. Emojis are not used.

## Patterns

- **One next step.** Home shows one main action and the reason for it. On a phone the red button in the bar does the same from every page. Everything else is quieter.
- **Short before long.** A lesson page begins with its summary in 30 seconds. Search gives an answer before the results. The player shows one thought per screen.
- **Something to do.** Most screens of the player ask for a choice. An explanation is never longer than a few sentences before the next action.
- **The way to the reward is visible.** Course, track and specialization show what is left, and what the certificate will look like.
- **Honest empty states.** An empty page says what will appear there and offers the first step. Zeros are not shown as achievements.
- **State in words.** A colour is always joined by text or an icon.
- **Tables on phones** scroll inside their own frame. The page itself never scrolls sideways from 320 px on.

## Right to left

Layout uses logical properties (`margin-inline-start`, `inset-inline-end`), so there is one style sheet for both directions. Only arrows and chart axes are mirrored in code.

## Accessibility

Targets are at least 44 px for main controls and 24 px for small ones. Focus is always visible. Every field has a label and errors are linked to it. The automatic rules of axe-core run on every page in four combinations of language, theme and size (`npm run test:e2e`). This is a test, not a certificate of conformity.
