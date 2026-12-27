# Development progress · release 4.0

Working file. It records decisions and the real status, so work can resume from the last finished step.
Branch: `claude/compassionate-ramanujan-41f6ho` (pull request 1). Never merge or publish without the owner's approval.

## Decisions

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
| P0 | None open. The 3.0 release closed the data-loss and access problems found earlier | – |
| P1 | The whole bilingual curriculum loads before the first screen | open |
| P1 | Answer keys are inside the public files even on the team server | open |
| P1 | No soft-skill, digital, AI, data, security, project or business curriculum beyond 40 units | open |
| P1 | Skills are self-rated only: no target, no evidence, no gap | open |
| P1 | One question type. No baseline, module or retention check | open |
| P1 | No content, knowledge, onboarding, mentoring, innovation or notification workflow | open |
| P2 | The interface red is not the company red. Large empty areas and oversized headings | open |
| P2 | The style sheet is 1100 lines of overrides on overrides | open |
| P2 | A minimum character count is the only rule for an application | open |
| P2 | Plan has one format, no dates, goals or history | open |
| P3 | No command palette, recent items, or collapsible navigation | open |

## Status

See the table at the end of each milestone in `CHANGELOG.md`.
