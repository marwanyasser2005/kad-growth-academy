# Next release · not published yet

- An employee can start at once. The plan and all lessons are open while HR confirms the job details. Steps are recorded on the profile after the confirmation, as before.
- **My data in the cloud:** a list of the own files, a copy of everything as JSON, deletion of single files and of the whole cloud account. Needs `supabase/migrations/20261231200000_own_data.sql`. Until it is applied the page says that nothing was deleted.
- The privacy page, the help text, the sign-in form and the confirmation name what is saved at Supabase and who can see it.
- The repair of old localhost links is no longer shown to everybody. Support opens it with `#/journey?repair=1`. Everybody else sees plain help for a missing email.
- The browser test of the roadmap no longer opens a WebSocket to the real project.

# 6.5.0 — Career enrollment integrity
- Guided bilingual onboarding: career stage → business area → department → role or training specialization → compatible grade → contextual development priority → review and confirmation.
- Students and graduates cannot select leadership titles or executive departments. Employee management titles require a matching grade. Generic duplicate project-manager choices are removed from discipline menus. The taxonomy is a proposed KAD HR model, not official appointments.
- The saved profile is immutable to the learner; database-operator corrections preserve previous records and audit reasons. The new SQL migration enforces 406 allowed path/job/grade combinations and rejects invalid historic profiles from new milestone recording. Hosted migration requires authorized project access; it is not applied automatically by Vercel.
- One visible roadmap entry point, a clearer local-learning/registered-profile distinction, role-specific next activities, progress and mobile-friendly review screens.
- Secure email link, optional one-time email code support and temporary same-browser localhost callback recovery; the project owner must configure the production Site URL, allowed redirect and email templates. Existing redirects issued before that change may fail.

# 6.4.0 — Test cloud roadmaps
- Email sign-in with Supabase Auth, distinct student, graduate and employee profiles, role-specific next steps and private self-reported records.
- HR approval and career transitions remain database-operator-controlled; employee permissions are not granted by a self-selected title.
- The Vercel test site connects to the configured public project. Account-based roadmap milestones remain separate from personal course assessment and Team-mode records.
- Sign-in is available without an anonymous data probe, including on slow networks.
- Verified the SQL Editor setup through protected API responses; authenticated browser scenarios use a mock service.

# 6.3.0 — Arabic-first certificate refinement

- Fully mirrored RTL artwork and LTR English layout, independent fonts and localized wording, dates, counts and duration.
- Adaptive wrapping for long names and course titles; isolated LTR certificate identifiers; bilingual export names and metadata.
- Preserves A4 course/track and A3 specialization sizes, honest sample and issuance states.

# 6.2.0 — Staff Learning & Certificate Suite

- Includes the 6.1 staff-directory pilot: 154 positions, 30 job families, 8 grades, role-based course gates, and optional Supabase directory sync.
- HR can preview and customize course access per employee, retaining company foundation courses. Server enforces the effective scope.
- Course, track and specialization certificates have three visually distinct KAD print layouts, exact estimated learning duration, clear issue status, and bilingual watermarked sample PDF/PNG exports.
- Vercel remains the static Personal deployment; authenticated Team runs on a persistent Node server.

# Changelog

## 5.0.1, second edition · 28 December 2026

The steps 5.1 to 6.0 of the assignment in one release: names in two scripts, approvals, a leadership program for every level, individual plans, a 90-day pilot, a knowledge hub, and KAD Mentor. The owner chose to keep the number 5.0.1. Where this text says 5.0.1 below, it means the first edition of the same day.

### Added

- **A name in Arabic and in English.** Everybody is asked once for both. Greetings, lists, notices and certificates use the spelling of their language.
- **Approvals.** Lessons, cases, leadership levels, videos, templates and samples go from review to technical review to the approval of KAD, for exactly one version of the text. Only approved content can be required. Everything else stays open and says that it is a proposal.
- **KAD LEAD.** Ten levels, two units each, with practice, a worksheet, a real application, a four-point review, and follow-ups after 30, 60 and 90 days. Three workshop kits to print.
- **KAD Case Studies.** Twelve engineering situations with the effects of every decision, one of them across six roles.
- **Individual development plans** with reasons, dates, a reviewer and a history. The way from learning to habit appears as six stages of a building.
- **Company view.** Figures without names, small groups hidden, skills that only one person holds, figures of the quality team, and a restricted view for the development of successors.
- **The 90-day pilot** as a template with targets, samples of real handovers, and a human decision.
- **Knowledge hub** with twelve shelves and 27 bilingual samples. A workshop can end in an article that somebody else approves.
- **KAD Mentor.** Eight conversations to rehearse, a check for emails, lessons in four steps, a plan for a coaching talk, the next step with its reasons, and questions with sources. It needs no AI service.
- **Register of videos** with ratings, reports of broken ones, and who has really watched them.
- **Running the service:** settings for three kinds of installation, files for Windows and Linux, a restore drill, a status check, log files.
- A brand review sheet for the decision of KAD about colours and names.
- Backups show what they hold and can be combined with the present record. Lessons from Personal mode can be kept on the company server as an own statement.

### Changed

- Specialization certificates are called "شهادة إتمام التخصص". Numbers of lessons and tests name their total everywhere.
- The optional AI service has a monthly budget, a Stop button and one retry at most. Email addresses, phone numbers, long numbers and passwords are taken out on the server before a request.
- Assignments can hold courses, tracks, specializations, cases and leadership levels, with a start date and a reason.

### Fixed

- White text on the red of the dark theme had a contrast of 4.25. It is 4.69 now.
- Finished lessons from release 3 count in the points again.

### Upgrading

- The database gets the steps 9 and 10 at the first start, after a complete copy (`kad-elevate.before-v10.sqlite`). A database of 5.0.1 was upgraded without a lost row.
- **Open assignments stay visible. New required assignments need approved content.** Approve the lessons that you use before you upgrade a running installation.
- Browser records need nothing. 5.0.1 opens the new records without a loss.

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
