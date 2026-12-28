# Implementation status: 5.1 to 6.0

One durable tracker for the KAD ELEVATE master assignment. Update it at every checkpoint.

- **Baseline:** `main` at `15ef906`, release 5.0.1, live at kad-growth-academy-main.vercel.app.
- **Working branch:** `claude/compassionate-ramanujan-41f6ho`. The owner approved publishing Personal mode on 28 December 2026 under the number 5.0.1. Every further release needs a new approval.
- **Statuses:** Not Started · In Progress · Implemented (code there, not fully tested) · Locally Verified (automated or manual evidence in this repository) · Requires External Verification · Blocked · Completed.

## Resume here

1. `git log --oneline 15ef906..HEAD` shows the finished steps. `git status` must be clean before new work.
2. `npm ci && npm run check && npm run build && npm test && npm run test:e2e`.
3. Continue with the first row below that is not verified. Never edit a finished migration that was released (1 to 8). Steps 9 and later are not released yet.

## Baseline measurements (5.0.1)

| What | Result |
|---|---|
| Unit and API tests | 220 of 220 |
| Browser scenarios | 62 (35 personal, 12 team, 15 page sweeps) |
| Lighthouse, live site | mobile 98 (LCP 2.3 s, 282 KiB), desktop 100 |
| First load | 127 KiB script |
| Content | 12 courses, 160 lessons (13 flagged for specialists), 7 specializations, 26 departments, 136 videos, 567 lesson questions, 19 simulations, 78 prompts, 27 templates |
| Known gaps at the start | one name per person; no points for lessons from release 3; assignments did not ask for an approval; managers were the only reviewers; no follow-up after a review; no program per leadership level; no engineering case library |

## Requirements

| ID | Requirement | Mode | Status | Evidence | Open |
|---|---|---|---|---|---|
| R-NAME-1 | Name in Arabic and English, asked for, used in greetings, certificates, lists, notices, reports | both | Locally Verified | `tests/names.test.mjs`, `tests/api-admin.test.mjs`, browser "first visit", "a certificate asks for the name" | |
| R51-TXT | Text fixes: specialization certificate, درسًا واحدًا, نحو ساعتين, plural and case rules | both | Locally Verified | `tests/store.test.mjs`, `tests/helpers/arabic.mjs` in every page sweep | |
| R51-PROG | Named done/of/percent for track, course, specialization, overall, skills; points explained; zero-points case | both | Locally Verified | `src/ui/measure.mjs`, `tests/awards.test.mjs` | |
| R51-FIRST | Keep "أول دور في الطريق…" and the Team request limit fix | both | Locally Verified | browser "first visit", `tests/server.test.mjs` | |
| R51-ORG | Reviewer, acting reviewer, subdiscipline, second department, executive role, titles apart from permissions | team | Locally Verified | `tests/api-admin.test.mjs` | department names need KAD confirmation |
| R51-IMP | Import with template, trial run and error report | team | Locally Verified | `tests/api-admin.test.mjs`, browser "administration" | |
| R51-HOME | Home order and states | both | Locally Verified | `src/pages/home.mjs`, browser "first visit", "individual plan", page sweeps |  |
| R51-STAGE | Building stages from assessment to occupancy | both | Locally Verified | `src/core/building.mjs`, `tests/idp.test.mjs`, `/progress` |  |
| R51-GOV | Draft → Under Review → Technically Reviewed → KAD Approved, revision-specific, gate for assignments | team | Locally Verified | `tests/api-approvals.test.mjs`, browser "only approved content can be required", `/studio/approvals` | KAD names reviewers and approves real content |
| R51-VID | Video register, ratings, broken links, watch queue | both | Locally Verified | `tests/api-videos.test.mjs`, browser "a broken video", `/studio/videos`; 144 of 144 addresses answered on 28 December 2026 | people of KAD watch the videos; captions are not checked |
| R51-BRAND | Brand review sheet | docs | Locally Verified | `/about/brand`, measured contrast, page sweeps in both themes | decision of KAD |
| R51-OPS | Windows and Linux setup, environments, backup drill | team | Locally Verified (Linux) · Requires External Verification (Windows) | `tests/ops.test.mjs`, `docs/OPERATIONS.md`, `systemd-analyze verify` | one trial on a real Windows computer and behind real HTTPS |
| R52-LEAD | KAD LEAD, ten levels, two units each, facilitator kit, print | both | Locally Verified (Personal) | `content/lead`, browser "KAD LEAD", `/lead/workshop/:unit` | KAD review of titles and levels |
| R52-EXEC | 30-day delegation experiment | both | Locally Verified | browser "delegation experiment" |  |
| R52-CASES | Twelve bilingual cases with search, retry, saved results | both | Locally Verified (Personal) | `content/cases`, `tests/programs.test.mjs`, browser "case studies" | KAD specialist review of every case |
| R52-FLAG | Case 12 across roles, two outcomes, decision log, team exercise | both | Locally Verified (Personal) | browser "flagship", `/lead/workshop/flagship` | review of the invented authority limits |
| R52-RUB | Four-point handover rubric, second reviewer, no opportunity | team | Locally Verified | `tests/api-team.test.mjs`, browser "leadership work" |  |
| R53-IDP | Individual development plan, adjustments with reason, history | both | Locally Verified | `tests/idp.test.mjs`, `tests/api-team.test.mjs`, browser "individual plan" |  |
| R53-FLOW | Evidence → review → revision → verified → 30/60/90 | team | Locally Verified | `tests/api-team.test.mjs` (follow-ups, two reviewers, change of manager), browser "leadership work" |  |
| R53-DASH | Employee, manager, HR and executive views, suppression, CSV, print | team | Locally Verified | `tests/api-insights.test.mjs`, browser "company view and pilot" |  |
| R53-PILOT | 90-day pilot template, targets, handover quality, six-month scorecard, external measures | team | Locally Verified | `tests/pilot.test.mjs` (known numerators, edge days), `tests/api-insights.test.mjs`, browser "company view and pilot" | real people and real samples; decision by KAD |
| R54-HUB | Twelve knowledge sections with samples, filters, expiry, feedback | both | Locally Verified | `tests/hub.test.mjs`, browser "from a session to approved knowledge" | KAD review of the 27 samples |
| R54-SHOP | Workshop to approved knowledge | team | Locally Verified | `tests/hub.test.mjs`, browser "from a session to approved knowledge" |  |
| R54-INT | Integrations audited, off by default, documented | team | Locally Verified with stand-ins · Requires External Verification | `docs/INTEGRATIONS.md`, `tests/api-delivery.test.mjs`, `tests/api-sso.test.mjs` | real tenant, mail server, Teams channel |
| R60-MEN | KAD Mentor without AI | both | Locally Verified | `tests/mentor.test.mjs`, browser "KAD Mentor without any service" |  |
| R60-AI | Optional AI: disclosure, permission-aware retrieval, budget, cancel, kill switch | team | Locally Verified with stand-ins · Requires External Verification | `tests/mentor.test.mjs`, `tests/api-ai.test.mjs`, browser "AI workspace" | approved provider and contract |
| R70-QA | Full suites, browsers, widths, zoom, concurrency, performance, independent audit | both | Locally Verified (Chromium) | `docs/QA_REPORT.md` | Safari, Firefox, real phones, screen reader, penetration test |
| R70-DOC | Guides, registers, changelog, rollback, PR text | docs | Locally Verified | `docs/RELEASE_READINESS.md` and the guides |  |
