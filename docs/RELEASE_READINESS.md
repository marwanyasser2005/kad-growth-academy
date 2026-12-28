# Next release (steps 5.1 to 6.0): readiness

**State:** prepared on the branch `claude/compassionate-ramanujan-41f6ho`. Not pushed, not merged, not published. The live site still runs 5.0.1, and `package.json` still says 5.0.1: the owner chooses the number (6.0.0 is a proposal).

## Is it ready?

| Use | Answer |
|---|---|
| Showing it to the management | Yes |
| Publishing Personal mode in place of 5.0.1 | Technically yes. Records of 5.0.1 open unchanged, and going back loses nothing. The owner decides |
| Pilot in Team mode with 12 to 16 people | Possible after: a server that is always on, HTTPS, a restore drill on that server, named reviewers, approval of the content that will be required, and a privacy notice approved by Legal |
| Operation for the whole company | **Not yet.** The open gates below come first |

## Open gates

| Gate | Who |
|---|---|
| Approval of lessons, cases, leadership levels and samples. All of them are proposals today, 13 lessons need a specialist | Specialists of KAD and the department heads |
| Watching the 136 videos, beginning with those of required lessons; captions | Content team |
| Colours, names of the specializations and levels: [brand review sheet](../src/pages/brand-review.mjs), page `/about/brand` | Management |
| Privacy notice, retention periods, consent for pilots | Legal, HR |
| Trial on a real Windows server, real HTTPS, real mail or Microsoft 365 | IT |
| Safari, Firefox, iPhone, Android, screen reader | IT and one person who uses a screen reader |
| Independent security test of the installed service | An external party |
| 24 of 28 external source pages could not be opened from the build environment | Anybody with a normal connection: `npm run verify:sources` |

## Manual checklist, about 45 minutes

- [ ] First visit in Arabic and in English. Write both names. Both greetings are right
- [ ] One lesson with the voice on Edge or a phone: play, pause, change the language, leave the page. It stops
- [ ] One certificate in both languages, as PDF and on paper
- [ ] KAD LEAD: one whole unit of the own level
- [ ] One case study to the end, and once more with other decisions
- [ ] KAD Mentor: one conversation and one email
- [ ] Settings: export a backup, import it on a second device with "combine"
- [ ] Team mode: add a person, assign a lesson that is not approved as required. It is refused with a reason
- [ ] Approve that lesson with two other people, assign again, finish it, share evidence, review it with the four points
- [ ] Change the manager of a person. The new one sees the work, the old one does not
- [ ] Deactivate an account that is signed in. The next click asks for a sign-in
- [ ] `npm run team:backup`, `npm run team:drill`, `npm run team:status`
- [ ] Restart the computer. The academy comes back by itself

## Publishing Personal mode

1. Agree on the publication and the release number. Set it in `package.json`, `package-lock.json`, `RELEASE` in `backend/api.mjs` and the heading of `CHANGELOG.md`.
2. Push the branch, open a pull request into `main` with the text below, wait for the checks.
3. Merge. The static host builds `main`.
4. Open the live site in a private window and in a browser that used 5.0.1 before. Check Home, one lesson, one certificate.

**Going back:** revert the merge on `main`. Browser records of this release open in 5.0.1.

## Upgrading a Team installation

1. In 5.0.1: `npm run team:backup`.
2. On a test computer: drill that file with the new release, `npm run team:drill -- <file>`.
3. Stop, replace the program, `npm ci && npm run build`, start.
4. Approve the content that is in use, before anybody gives new required assignments.

**Going back:** [DATABASE_MIGRATION.md](DATABASE_MIGRATION.md#going-back).

## Packages

Personal mode, a folder for any static host:

```bash
npm ci && npm run build && tar -czf kad-elevate-personal.tar.gz -C dist .
```

Team mode, the program without data, settings or secrets:

```bash
git archive --format=tar.gz -o kad-elevate-team.tar.gz HEAD
```

## Rollout

Management view → content approval → pilot of 90 days ([LEADERSHIP_PROGRAM.md](LEADERSHIP_PROGRAM.md)) → decision by people, with the figures and their gaps → next departments.

## Text for the pull request

> **Approvals, leadership program, individual plans, pilot, knowledge hub and KAD Mentor**
>
> - Names in Arabic and English for greetings, lists and certificates
> - Content approvals for exactly one version of a text. New required assignments need them
> - KAD LEAD with ten levels, twelve engineering cases, individual development plans, follow-ups after 30, 60 and 90 days
> - Company view without names, 90-day pilot, figures of the quality team, knowledge hub with twelve shelves
> - KAD Mentor without an AI service. Budget, stop and masking for the optional one
> - Files and guides for Windows and Linux, a restore drill
>
> Database steps 9 and 10, with a complete copy before the upgrade. No new dependency. All external connections stay off.
> Test results: `docs/QA_REPORT.md`. Open points: `docs/RELEASE_READINESS.md`.
