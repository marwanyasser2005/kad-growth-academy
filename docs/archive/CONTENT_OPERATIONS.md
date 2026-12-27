# Content operations

## Files to edit

| File | Content |
|---|---|
| `src/data/academy.mjs` | Tracks, unit titles, principle, situation, trap, mission, level, video links |
| `src/data/depth/*.mjs` | Key ideas, weak and strong example, steps and five questions for each unit |
| `src/data/departments.mjs` | Departments, skills, learning paths, tips per track, career stages |
| `src/data/sectors.mjs` | Sector guides and their three questions |
| `src/data/curriculum.mjs`, `questions.mjs`, `practice.mjs` | Video library, its questions, practice cases and tools |

Then run `npm test`, `npm run build` and `npm run export`, and commit the output. `content/*.json` files are exports; editing them changes nothing.

## Rules for units and questions

- Write each text in Arabic and English. Keep the same meaning, not the same words.
- Questions are situations with one defensible best answer. Every wrong option must be something a reasonable colleague might do.
- Put the correct answer first in the source. The build gives each question a fixed mixed order, and the page shuffles it again on every attempt.
- Vary length: the tests fail if the longest or the shortest option is right in half of the questions.
- Never let a scenario bypass technical approval, safety or a code requirement.
- Do not use real client, project or colleague details. Public project names appear only in sector guides.
- Attach a video to a unit only when a reviewed library lesson covers the same topic.

## Subject review

The 3.0 content is general professional guidance. Before company-wide use, one experienced person from each department should review its path, tips and skills, and one from each sector its guide. Record the reviewer and date in the change that updates the file.

## Source review

For each resource, a human content reviewer should:
1. Open the actual source on the intended corporate network.
2. Confirm the official uploader and record the original title.
3. Watch the full selection, record exact duration and actual caption languages.
4. Check educational relevance, terminology, and misleading generalizations.
5. Confirm permitted institutional use under the source's applicable terms; do not equate public viewing with open licensing.
6. Confirm embedded playback or deliberately select external-link-only delivery.
7. Compare every assessment item with the authored brief and any source-specific claim.
8. Add the reviewer, review date, evidence location, content version, and next review date.

Do not download and rehost source videos or publish transcript copies without permission.
No TED resource is included in the active curriculum.
No provider logo, endorsement, accreditation, or certificate has been imported.

## Question-size rule

Current counts are **editorial complexity choices**, not claimed calculations from unverified video durations:
5 for foundation coverage, 7 for applied multi-concept lessons, and 10 for the extended integration lesson.

After duration and transcript review, use 5–10 questions per complete selection.
For a very long source, either curate a documented complete segment with its own objectives or divide it into lessons;
do not claim chapters that have not actually been authored and timed.

Each item must have one defensible best answer under its stated conditions.
Avoid diagnosing personalities, ranking employees, or presenting a theory as universal fact.
Scenario answers must not bypass technical approval, safety responsibility, or the company's project authority.
The current content explicitly distinguishes leadership influence from permission to approve engineering decisions.

## Maintenance policy

A practical internal review cadence is every 90 days and whenever a source changes.
This is a proposed operating policy, not an already scheduled automation.
A title change, ID replacement, or unavailable resource should open an editorial review;
preserve prior learning records with the prior lesson version rather than silently reinterpreting them.

## Automation supplied

`npm run verify:sources` can check public YouTube oEmbed metadata from a normal network.
It does not download videos, collect transcripts, or authenticate to YouTube.
A successful oEmbed response confirms metadata resolution only; it cannot certify playback, permissions,
caption accuracy, or assessment alignment. Manual review remains required.
