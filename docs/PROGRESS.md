# Development progress

Working file. It records decisions and the real status, so work can resume from the last finished step.
Branch: `claude/compassionate-ramanujan-41f6ho`. The owner approved publishing release 4.0 on 27 December 2026 (pull request 1) and release 5.0 on 28 December 2026 (pull request 2). Every further release needs a new approval.

## Releases 5.1 to 6.0

One branch, published as the second edition of 5.0.1, one tracker: [MASTER_IMPLEMENTATION_STATUS.md](MASTER_IMPLEMENTATION_STATUS.md).

| Topic | Decision | Reason |
|---|---|---|
| New personal data | Lives in fields that 5.0.1 already accepts (`drafts`, `simulations`, `activities`) | A browser can go back without losing work |
| Approval | Belongs to a fingerprint of the text | A changed text needs a new look |
| Required assignments | Refused without an approval | The company answers for what it demands |
| Unknown skill | Shown as unknown, never as zero | No look is not the same as no ability |
| Small groups | Hidden, also when two views could be subtracted | A figure must not point to a person |
| Pilot | Prepares a decision | People decide about people and money |
| Mentor | Fixed rules in the browser | No cost, no data leaves, and it says what it cannot do |

## Release 5.0

The owner found 4.0 silent and heavy and asked for videos, easier and more enjoyable learning, a better identity, a distinctive certificate for every track and course, and professional specializations with a large certificate.

| Topic | Decision | Reason |
|---|---|---|
| Heavy lessons | The same text as short screens (`src/pages/play.mjs`), and the page stays | 160 lessons get better at once, and nothing has to be written twice |
| Voice | Voices of the device through the Web Speech API, captions as the fallback | No provider, no key, no cost, no data to a server of ours |
| Learning record | Unchanged. New data uses fields that 4.0 already accepts | A device can go back to 4.0 without losing work. 4.0 rejects unknown fields |
| Certificates | One SVG for screen, print, PNG and PDF, drawn from the record | One design to maintain, and no upload |
| Specializations | Groups of existing courses in `content/specializations.txt` | The company can change them without code |
| Videos | Links in `content/videos.txt`, each with a lesson. Own covers | No random videos, and no contact with YouTube before a click |
| Word "academy" | Only for the platform. The twelve units are courses | The owner speaks of courses. Addresses and ids stay |
| Brand | Only the red `#BE1E2D` and the logo are of KAD. All other colours are proposals | No brand manual was supplied |

| Status | |
|---|---|
| Done | Identity, player, voice, quick answers, word of the day, town and levels, certificates, specializations, 116 videos, tests, documentation |
| Open | What needs people: [COMPANY_CONFIGURATION.md](COMPANY_CONFIGURATION.md) and [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) |

What was found and fixed on the way stands in [QA_REPORT.md](QA_REPORT.md).

## Release 4.0: decisions

| Topic | Decision | Reason |
|---|---|---|
| Framework | Keep vanilla ES modules, Node and SQLite | The app works, needs no runtime dependencies, and the rules are shared by browser and server |
| Build | `esbuild` as the only development dependency | Code splitting and minification. The old build put everything in one 986 KB page |
| Content | Plain text files in `content/`, one line per bilingual field (`English || العربية`) | Reviewers can edit them. A strict parser stops the build on a missing translation or a broken question |
| Answers | Built into separate `content/keys/*.json` files | Personal mode reads them. The team server never serves them and grades by itself |
| Tracks | LEAD, CONNECT, SOLVE, DELIVER, ADAPT, CRAFT stay as collections | Lesson IDs do not change, so progress is kept. Every lesson has one home academy |
| Brand | KAD red `#BE1E2D`, ink `#1E1C1B`, paper `#F2F0EC`, all read from the logo and kadesigns-eg.com on 2026-12-27 | Observed values, not an official brand guideline |
| Type | Plus Jakarta Sans and IBM Plex Sans Arabic, self-hosted WOFF2 | Requested. Both use the SIL Open Font License |
| Roles | `users.role` keeps learner, manager, admin. Extra roles live in `user_roles` | Old databases upgrade without rebuilding the users table |

## Baseline before 4.0 (commit a7c9b12)

- 61 unit and API tests and 9 browser scenarios pass.
- Lighthouse mobile: 64 without compression (LCP 5.9 s, 1011 KiB), 94 with gzip (LCP 2.7 s, 330 KiB). Desktop: 96.
- 40 units, 200 unit questions, 20 video lessons, 119 library questions, 9 cases, 9 tools, 11 departments, 8 sector guides.

## Problems found in the 3.0 audit

| Level | Problem | Status |
|---|---|---|
| P0 | None. Release 3.0 had closed the data-loss and access problems found earlier | – |
| P1 | The whole bilingual curriculum loads before the first screen | Done: pages, lessons and keys load on demand |
| P1 | Answer keys are inside the public files even on the team server | Done: the server grades and answers key files with 404 |
| P1 | No soft-skill, digital, AI, data, security, project or business curriculum beyond 40 units | Done: 12 academies, 160 lessons |
| P1 | Skills are self-rated only: no target, no evidence, no gap | Done: four separate signals, targets, verified records |
| P1 | One question type. No baseline, module or retention check | Done: four types, module, final, baseline, 7 and 30 days |
| P1 | No content, knowledge, onboarding, mentoring, innovation or notification workflow | Done in Team mode |
| P2 | The interface red is not the company red. Large empty areas and oversized headings | Done: new design system |
| P2 | The style sheet is 1100 lines of overrides on overrides | Done: tokens and five files |
| P2 | A minimum character count is the only rule for an application | Done: different words are needed, and only reviewed evidence can support a verified skill |
| P2 | Plan has one format, no dates, goals or history | Done: six horizons, goals, review date, calendar file, sharing |
| P3 | No command palette, recent items, or collapsible navigation | Done |

## Problems found while building and reviewing 4.0

| Problem | Status |
|---|---|
| Two open tabs redrew each other without end | Done, with a test |
| Text typed just before closing, or while a page refreshed, was lost | Done, with tests |
| Services that were switched off stayed in the menu | Done |
| Search ranked weak matches first for common Arabic words | Done, with the required words as tests |
| Four project links on the company page answered 404 | Done: taken again from the company website, and checked by `verify:sources` |
| A reviewer could approve a text that they had changed themselves | Done, with a test |
| Department paths could be renamed but not changed without code | Done: "Edit path" in Administration |
| Chart text was too small on phones, name fields too narrow in tables | Done |
| A lesson needed 2.8 s on a slow phone because its files loaded one after the other | Done: 1.9 s |
| Pass mark, retry rules, career stages and data periods could only be changed in code | Done: Administration, "Rules and data" and "Departments" |
| The browser's back button always led to the top of a page | Done: it returns to the place and the link, also after a reload |
| Analytics showed activity but not results: no baseline against final test, no retention, no gaps | Done: the tab "Results", and gaps for a manager's own team |
| Recently opened items were stored but shown nowhere | Done: Home, My learning and the command window |
| Email and Teams existed only as a sentence in the documentation | Done: built, off by default, tested with local stand-ins |
| The syntax check missed a duplicate name that stopped the server | Done: every file is parsed |
| The short fade of a new page lowered the text contrast for a moment, also for people who ask for less motion | Done: no fade with reduced motion |
| With reduced motion, a transition of 0.01 ms ran on every nested element. On a slow computer the open menu had no readable text for some frames. CI found it | Done: no transitions with reduced motion |
| Arabic pages said "7 يومًا" instead of "7 أيام", and similar | Done, with a check of every page and every content text |
| Two of four recommended Arabic font weights were missing | Done: all four, measured without a loss of speed |
| The extra font weights made the first visit 0.3 s slower in Lighthouse | Done: the first page and its fonts load side by side, 2.3 s again |
| On a new device, finished lessons counted no learning time. On the same device they counted 25 minutes instead of 15 | Done, with tests |
| A link to a page with parameters lost them when somebody opened the academy for the first time | Done, with a test |
| The checks missed a name that was used without importing it | Done: `npm run check` finds it |
| No way to recover a password without an administrator, to link a document to evidence, or to add a recording | Done |

## Milestones

| Commit | Content |
|---|---|
| `a6cb240` | 155 lessons, content format and checks (5 more were added in the second review) |
| `6fa63fe` | Simulations, prompts, glossary, guides |
| `a76934b` | New application and design system |
| `838e4ea` | Team service and its pages |
| `d8aa6cb` | Tests, search, container, CI |
| `265a8da` | Browser tests and their findings |
| `9d6e377` | Faster loading, own data export |
| later | Documentation, second review, see `git log` |
