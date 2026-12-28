# Database upgrades

## What happens at start-up

1. The service reads the version of the file (`PRAGMA user_version`).
2. If it is older, a complete copy is written first: `kad-elevate.before-v8.sqlite` in the same folder.
3. Every missing step runs once, each in its own transaction. If a step fails, it leaves no trace and the service does not start.
4. If the file is newer than the program, the service refuses to start.

| Version | Release | Content |
|---|---|---|
| 1 | 3.0 | Department and career stage, one open assignment per person and lesson |
| 2 | 4.0 | Eight roles, settings, notifications, profile fields |
| 3 | 4.0 | Tests on the server, verified skills, shared plans, certificates, external certificates, feedback |
| 4 | 4.0 | Onboarding, mentoring, workshops |
| 5 | 4.0 | Company articles with versions, searchable documents |
| 6 | 4.0 | Content studio with versions |
| 7 | 4.0 | Ideas, AI usage without texts, queue of messages |
| 8 | 4.0 | Document link of evidence, recording of a workshop, password links, calendar addresses |
| 9 | next | Names in Arabic and English, reviewer and deputy, second department, further roles |
| 10 | next | Approvals, practice results, follow-ups, plan versions, pilots, quality figures, workshop notes and actions, feedback on articles and videos, earlier learning |

Release 5.0 has no new step. It writes certificates of tracks and specializations into the existing table: the column `academy` then holds `track:lead` or `spec:team-leadership` instead of the id of a course.

No step removes or renames a table or column. The test `tests/migrations.test.mjs` upgrades a real database of release 3.0 and compares every record.

**Roles.** Administrators of 3.0 become administrator and HR. Managers stay managers. Everybody else is an employee.

## Going back

**From the next release to 5.0.1:** stop the service, put `kad-elevate.before-v10.sqlite` in place of the database, delete the files that end in `-wal` and `-shm`, and start 5.0.1. Release 5.0.1 refuses to open a database of version 10. Work saved after the upgrade is not in the copy.

**From 4.0 to 3.0:**

The safe way is:

1. Stop the service.
2. Put `kad-elevate.before-v8.sqlite` in place of `kad-elevate.sqlite` and delete the files that end in `-wal` and `-shm`.
3. Start release 3.0.

Work saved after the upgrade is not in that copy.

Release 4.0 can be put back at any time, because the database did not change. It shows certificates of tracks and specializations with their short code instead of a title.

Release 3.0 can also open a database of version 8, because nothing was removed. Signing in, reading and saving progress were tested. It ignores the new tables, and accounts created or changed with it do not receive roles of 4.0. Use this only to bridge a short time.

## Adding a step

Add a function to the end of `MIGRATIONS` in `backend/migrations.mjs`. Only add tables, columns or indexes. Extend `tests/migrations.test.mjs`, and add new tables that hold personal data to `PERSONAL` in `backend/routes/admin.mjs`; a test fails when one is forgotten.

## Records in the browser

The browser record has its own version. Records and backup files of releases 1 to 3 are upgraded when they are opened: completed lessons, scores, applications, notes, saved items, cases and ratings are kept. A half-finished quiz of release 3.0 starts again, because its questions changed. Release 5.0 uses the same record as 4.0; sound, speed and voice are kept apart from it, on the device only.
