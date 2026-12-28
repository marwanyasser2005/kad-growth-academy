# Changelog

## 5.0.1 · December 2026

- After the start of the very first lesson, Home no longer says "0 lessons done". It says that the first floor is on its way.
- A ring at zero stays empty instead of showing a dot.
- Team mode: the limits for requests from one address and for AI requests of one person began again with every new minute of the clock. The minute now begins with the first request.

## 5.0.0 · 28 December 2026

The same curriculum, but easier, livelier and more rewarding: lessons play as short screens with a voice, 116 more videos, a new identity, and a certificate for every track, course and professional specialization.

### Added

- **The lesson player.** A lesson runs as short screens in six parts: situation, idea, steps, try, check, apply. It starts with a guess, asks for a choice on most screens, and ends with a plan that is put together in four taps. Leaving and coming back continues at the same place.
- **A voice that explains.** On request the device reads the lesson aloud in Arabic or English and turns the screens by itself, in four speeds. A device without a voice in that language shows the text as timed captions instead. Nothing is recorded or sent to a server of ours.
- **Videos for every course.** 116 clips from known publishers next to the 20 of the leadership library, 40 of all 136 in Arabic. They can be searched and filtered by topic and language, appear inside the lessons that they belong to, and come with a hint of what to look for.
- **Certificates** for every track, every course and every specialization, in Arabic or English, as PNG, PDF or on paper. In Team mode the server issues them with a number and a code that opens the verification page. A sample shows the certificate before it is earned.
- **Seven professional specializations.** Three to four courses each. The large certificate shows every completed course with its lessons, hours, result and date.
- **A town that grows.** Every course is a building that rises with its lessons, every track a staircase, every specialization a district. Points lead through nine levels, from the foundation stone to the city. All of it is private; nobody is compared.
- **Quick answers.** Search answers a question such as "ما معنى RFI" or "how do I get a certificate" at once, above the results.
- **Word of the day** on the home page: ten seconds, three choices.
- **Short sounds** for right answers and certificates. They can be switched off at the top of every page.

### Changed

- New identity: night blue, a colour for each of the 12 courses, drawings instead of empty covers, larger cards. The red of KADesigns stays the accent. The colours are a proposal of this academy, not official brand colours.
- Arabic headings, menus and buttons use the typeface Alexandria. Long Arabic text stays in IBM Plex Sans Arabic.
- "Academies" are called courses. Addresses, saved progress and reports keep working.
- Home shows one next step, this week, the word of the day and the next certificate before anything else. A lesson page begins with its summary in 30 seconds.
- The menu has nine places, and everything else under "More". Phones have a bar at the bottom with a button that continues where you stopped.
- The page of a video says that nobody has reviewed the whole video for KAD yet.

### Fixed

- The icon file was requested again on every page of the published site. It is now cached like scripts and fonts.
- A jump over the explanation to the questions does not count as reading a lesson.
- Two pages could use the same name for a button, so that the button of one page stopped working after a visit to the other. The checks now report this.

### Upgrading

- Nothing to do. The learning record has the same form as in 4.0: a device can go back to 4.0 and forward again without losing anything. The database has no new step.
- Completion records that a team server issued with 4.0 stay valid and open with the new design.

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
