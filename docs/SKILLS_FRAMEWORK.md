# Skills framework

**A proposal.** The 34 skills, their levels and targets were written for this academy. KAD has not approved them. HR can change every target, department and name without code.

## Skills

Nine groups: people, leadership, digital, AI, data, engineering, delivery, business and security. Each skill has a description, observable behaviours, lessons and practice. The list with the number of lessons is in [CURRICULUM_MAP.md](CURRICULUM_MAP.md#skills), the source in `content/skills.txt`.

## Levels

| Level | Meaning |
|---|---|
| 1 Awareness | Knows the idea and can recognize it |
| 2 Basic | Applies it with guidance |
| 3 Working | Applies it alone in usual situations |
| 4 Advanced | Handles difficult cases and helps others |
| 5 Expert | Shapes how the organization does it |

## Four kinds of signal

They are shown next to each other and never mixed.

| Signal | Comes from | Highest level | Seen by |
|---|---|---|---|
| Self-rating | The person | 5 | The person |
| Knowledge | Passed lesson checks | 3 | The person, manager, HR |
| Practice | Applications and simulations | Count only | The person |
| **Verified** | A manager who saw the work, reviewed evidence, or a confirmed certificate | 5 | The person, manager, HR |

A test cannot show advanced practice, so knowledge stops at 3: one passed lesson gives 1, half of the lessons of a skill 2, nine tenths 3.

**A self-rating or a test never becomes a verified level.** A verified record needs a person, a reason and a date. The person can read all three. Nobody can verify themselves.

## Gap and confidence

The gap is the target minus the level used for planning. That level is the verified one. If there is none, it is an estimate, marked "Estimated": the self-rating, lowered by up to one level when tests do not support it, or the knowledge level.

| Confidence | When |
|---|---|
| High | Verified within the last year |
| Medium | Verified earlier |
| Low | Passed lessons and practice, not verified |
| None | Only a self-rating, or nothing |

## Targets

The proposal follows department and career stage (`skillTargets` in `src/core/skills.mjs`): main skills of the department rise from 1 to 4, shared skills such as communication, security and responsible AI apply to everybody, leadership begins at the third stage. Targets that the company sets in **Administration → Skill targets** replace the proposal and are marked as company targets. The main skills and lessons of a department, and the lessons of a career stage, are changed under **Departments**.

## Suggestions

`src/core/recommend.mjs` gives points and shows the reasons in words:

1. Assigned by a manager, late ones first
2. Pinned by the person
3. Part of the current onboarding step
4. Topics of wrong answers in recent tests
5. Largest gap to a target, at a level that suits the career stage
6. Path of the department, skills of a goal, lessons already started
7. Path of the career stage and the sectors of the person

A lesson whose earlier lesson is unfinished moves down, and the earlier lesson moves up. People can pin or hide a suggestion; an assigned lesson cannot be hidden. Every suggestion is marked as required, suggested or optional. Reviews after 7 and 30 days appear separately on Home.

## What it is not for

The framework supports learning conversations. The academy does not rank people and gives no recommendation about hiring, promotion, pay or dismissal. Do not use its numbers alone for such a decision.
