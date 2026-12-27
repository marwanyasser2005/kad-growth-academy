# Quality report · 3.0.0

Date: 2026-12-27. Environment: Linux, Node 22.24, Chromium through Playwright 1.63.

## Executed

| Check | Result |
|---|---|
| `npm run check` | Pass |
| `npm test` | 61 of 61: content rules, record validation and migration, search, CSV, password helpers, and the real API over HTTP |
| `npm run test:e2e` | 9 of 9 scenarios in Chromium |
| Accessibility rules (axe-core, WCAG 2.2 A and AA) | 0 violations on 34 pages in 4 combinations (Arabic and English, light and dark, 390 px and 1360 px), and on 7 Team pages and the account dialog in one combination |
| Sideways scrolling and broken text | None on 80 routes in the same 4 combinations |

The browser scenarios cover: building a plan and completing a unit; restoring a cleared or damaged record; reset and backup; two tabs; search; a static site without the team service; sector checks; and Team mode from account creation to assignment, offline work, evidence, review, report and sign-out on a shared device.

## Limits of automated accessibility tests

They find only part of the possible problems. Nobody has yet tested with a screen reader or with users who have disabilities.

## Not tested

- YouTube playback and the current availability of each video. The build network does not reach YouTube.
- Safari, Firefox and real phones.
- The Docker files. Docker was not running in the build environment.
- Many simultaneous users, and an external security test.
- Review of the content by KAD specialists. Department names, sectors and project grouping were checked against kadesigns-eg.com on 2026-12-27; the learning content itself was not reviewed by the company.
