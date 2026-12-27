# Changelog

## 4.0.0 · 27 December 2026

The academy grew from a leadership course into a learning and development platform for the whole office.

### Added

- **Twelve academies with 160 lessons** in Arabic and English: soft skills, leadership, digital transformation, AI essentials, AI for engineering, professional practice, project delivery, data, cybersecurity, business, innovation and onboarding. The six tracks LEAD, CONNECT, SOLVE, DELIVER, ADAPT and CRAFT stay as collections.
- **Four question types**, module tests, final tests, a baseline test, and short reviews after 7 and 30 days. 567 lesson questions.
- **Skills.** 34 skills with behaviours, targets, gaps and evidence. Self-rating, knowledge, practice and verified level are shown apart.
- **Development plan** from one week to one year, goals, career paths, onboarding journeys and mentoring. Every suggestion says why it is there.
- **Practice lab** with 19 branching simulations, next to the nine cases and the leadership challenge.
- **AI workspace** with 78 bilingual prompts and a prompt checker that works on the device. Assistant, coach, role-play and document questions appear only when the company connects an approved provider.
- **Knowledge hub**: guides, 83 terms, sectors, department pages, articles by colleagues with review and versions, workshops, directory and searchable documents with access rights.
- **Innovation hub**, achievements, completion records that can be verified, notifications with preferences.
- **Team mode**: eight roles, content studio, analytics with CSV and Excel, administration of company text, departments with their paths, skill targets and features, optional single sign-on.
- **Rules without code**: pass mark, when answers appear, waiting time after a failed final test, names of departments and career stages, their lessons and skills, and how long old data is kept.
- **Results** in the analytics: first answers, baseline against final test, what people remember after 7 and 30 days, verified levels against targets. Managers see where their team can grow, without private data.
- **Career interests** that move matching lessons up a little, experience that helps for every role, and practice and mentors inside the plan.
- **Private calendar addresses** for Outlook, off by default. A **link by email** for forgotten passwords when the company uses email.
- Evidence can link to a document, workshops to a recording.
- **Email and Teams**, off by default. Email needs a server address and a switch in Administration, and everybody can turn it off. Teams receives company news only.
- Search in both languages with Arabic spelling variants, a command window (`Ctrl` + `K`), saved and recently opened items. Going back returns to the same place on the page.
- Your own data on the company server can be downloaded in Settings. If an administrator downloads it, you are told.

### Changed

- New design: calm paper, thin lines, title blocks, one accent. Light, dark and strong contrast. The accent is now the red of the company website.
- Fonts are Plus Jakarta Sans and IBM Plex Sans Arabic, served by the academy.
- Pages, lessons and answer keys load when they are needed. In Team mode answer keys never leave the server.
- Content lives in text files with both languages on one line. The build stops on a missing translation or a broken question.
- 26 departments and 8 career stages. The four stages of 3.0 are mapped to the new ones.
- `dist/` and generated files are no longer stored in the repository.
- An application needs different words, not only 80 characters. Saved applications stay valid.

### Fixed

- A tab that still showed release 2.1 after the update could overwrite newer work. Release 4 keeps its own record (`kad-growth.open.v4`), takes over what an older tab adds, and never changes the earlier record.
- Drafts of ideas and long articles come back complete, and a late AI answer no longer clears a form on another page.
- The automatic database copy before an upgrade gets its name only when it is complete.
- The complete curriculum (about 1 MB) loaded before the first screen. The first visit now needs about 250 KB, and a lesson loads only its module.
- On a team server the answer keys were part of the public files.
- The right answer was the longest option in 32% of the English and 40% of the Arabic questions. Now it is below 20%, so length gives no hint.
- The accent colour was not the red of the company.

### Upgrading

- Records, backup files and team databases of releases 1 to 3 open without a manual step. See [docs/DATABASE_MIGRATION.md](docs/DATABASE_MIGRATION.md).
- A half-finished quiz of release 3.0 starts again, because its questions changed. Scores, completed lessons, notes and applications stay.
- Old addresses are forwarded to the new pages.
- Run `npm ci` once: the project now uses `esbuild`, and four optional packages on the server.

## 3.0.0 · 27 December 2026

Plans for 11 departments and 4 career stages, 8 sector guides, the CRAFT track, 200 rewritten unit questions, Team mode with accounts, assignments, evidence and reports, search with Arabic spelling variants, and fixes for lost drafts and access rights.

## 2.0 to 2.1 · September 2026

Thirty bilingual units in five tracks, the first Team mode with a server, recovery copy in the browser, new look.

## 1.0 to 1.2 · September 2026

Leadership library with 20 videos and 119 questions, practice cases and tools, completion rules, dark theme.

Documents of these releases are in [docs/archive](docs/archive).
