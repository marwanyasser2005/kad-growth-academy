# Architecture

```text
content/*.txt ──► build ──► dist/  (HTML, script, styles, content as JSON)
                              │
Personal mode   any static web server ──► browser record (localStorage + IndexedDB)
Team mode       backend/server.mjs ─────► the same page + JSON API ──► SQLite file
                                                     ├─► optional: AI provider, embeddings
                                                     ├─► optional: OpenID Connect sign-in
                                                     └─► optional: email, Teams channel
```

One code base serves both modes. The team server marks its page with `<meta name="kad-mode" content="team">`. A static copy never calls an API and never shows a sign-in form.

## Why it is built this way

| Decision | Reason |
|---|---|
| Plain ES modules and HTML templates, no framework | The project had no framework before 4.0. A rewrite would add risk and size without a gain for the learner |
| One build tool (`esbuild`) | Splits every page into its own file and checks that all icons and content exist |
| Content in text files | Authors read and review Arabic and English side by side. The build turns them into JSON |
| Node.js with its built-in SQLite | One process and one file. Enough for a company of this size, easy to back up |
| Rules shared by browser and server | `src/core/assess.mjs`, `skills.mjs`, `search.mjs` and others run in both places, so results never differ |

## Folders

| Path | Role |
|---|---|
| `src/app.mjs` | Address table, page life cycle, start-up |
| `src/core/` | Rules and data without any page: record, tests, skills, recommendations, search, certificates (`awards.mjs`), levels, team connection |
| `src/ui/` | Building blocks: components, charts, frame, search window, icons, drawings, certificates, sound and voice |
| `src/pages/` | One file per page. It exports `page={title,view,load?,after?,…}` |
| `src/styles/` | `tokens.css` (values), `base.css`, `components.css`, `layout.css`, `pages.css`, `learn.css` (cards, courses, videos, certificates), `play.css` (the player) |
| `content/` | Lessons, questions, videos, specializations, prompts, templates, departments, skills, glossary, sources, company facts |
| `backend/routes/` | One file per area. Each returns a list of `[method, path, handler, permission, options]` |
| `backend/lib/` | Content reader, roles, settings, completion rules, skill gaps, documents, AI adapters, sign-in, message queue, spreadsheet writer |
| `backend/migrations.mjs` | Numbered database upgrades |

## How a page is drawn

1. The address after `#` selects a row of `PAGES` in `src/app.mjs`. Its file is loaded once.
2. `load` fetches what the page needs. `view` returns HTML as text. Every text from a person passes `esc()`.
3. Handlers are registered with `on({"click name":…})` and found through `data-action`, `data-change`, `data-input` and `data-form`. The names are one list for all pages; `npm run check` reports a name that two files use. There are no inline scripts, which the security policy forbids.
4. When a page is drawn again, typed text, focus, cursor and scroll position are carried over. Dialogs are never replaced from behind. Going back restores the place and the link that was used.

Old addresses from releases 1 to 3 are redirected by the table `MOVED`.

## Loading

The first view needs the page, one style sheet, about 127 KiB of script (before compression, with the page of the first visit), two preloaded fonts (the typeface for long Arabic text follows while the first page is read) and `catalog.json`. `details.json` and the page file travel at the same time. Lessons and answer keys are one file per module, so opening a lesson does not load the curriculum. The service worker stores the frame at the first visit, and content when it is first opened. It never stores anything under `/api/`.

## The lesson player

`src/pages/play.mjs` cuts the text of a lesson into screens (`build()`) and keeps the place in `state.drafts["play:<lesson>"]`. Answers, reading marks and applications go through the same functions as on the lesson page (`src/core/learning.mjs`), so both views always agree and nothing is counted twice.

`src/ui/speech.mjs` reads with the Web Speech API of the browser. It asks for the voices once, prefers natural ones, and uses only voices on the device for lessons that the company wrote. Without a voice, or when a browser never reports the end of a sentence, a timer moves on.

## Certificates

`src/core/awards.mjs` decides from the record which certificates are earned. Their references are `soft` (a course), `track.lead`, `spec.team-leadership` and `leadership` (the video library). In Team mode the server decides again from its own data (`earned()` in `backend/routes/growth.mjs`) and gives the number.

`src/ui/cert.mjs` draws one SVG. The PNG is that picture on a canvas, and the PDF holds the picture on one page of the right size; both are made in the browser and are never uploaded. The QR code is calculated in `src/ui/qr.mjs`.

## The record

`src/core/state.mjs` describes the record, repairs imported data and upgrades the records of releases 1 to 3. `store.mjs` saves it after every change and flushes typed text when the page closes. `idb.mjs` keeps a second copy. Two open tabs merge their work. The form of the record did not change between 4.0 and 5.0, so both releases can open it. Sound, speed and chosen voices are settings of the device and stand apart in `kad-growth.device`.

In Team mode each account has its own record on the device. Reading marks, applications and lesson checks go to the server at once, or wait in a queue while the connection is down. Every lesson check carries an ID, so a repeated request is counted once. Notes, drafts, reflections and self-ratings are never sent.

## Tests and answer keys

The build writes questions and keys into separate files. Personal mode loads a key file only when answers are submitted. The team server grades by itself and answers every request for a key file with 404. The correct answer is sent after a pass or after the third attempt. See `src/core/assess.mjs`.

## API

JSON over HTTPS, 111 routes (113 with single sign-on). Every route declares the permission it needs in one place, and `tests/permissions.test.mjs` checks the complete table for every role. Errors have the form `{"error":{"code","message"}}` in the language of the reader.

Roles and permissions are in `backend/lib/roles.mjs`. Who may see whom is decided in `scopeSql` in `backend/api.mjs`: HR sees everybody, a head the department, a manager the direct reports.

## Messages

`notify()` in `backend/api.mjs` writes a notice into the database. If email is configured, switched on and wanted by the person, `backend/lib/delivery.mjs` puts it into the table `deliveries`. A timer sends what is due every 30 seconds, tries again up to six times with growing pauses, and skips a notice that was read in the meantime. Channels are small functions, so another one can be added there.

## Changing the database

Add a new entry at the end of `MIGRATIONS`. Never edit an old one, and never remove a column that an older release reads. Before an upgrade the program copies the database file. See [DATABASE_MIGRATION.md](DATABASE_MIGRATION.md).

## Limits of this design

One server process holds the sessions and sign-in counters. Do not run two copies on one database file. For several thousand active people a server database such as PostgreSQL would be the next step; all SQL is in `backend/`.
