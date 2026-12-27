# Content guidelines

Two ways to change content:

- **Content studio** in Team mode, for lessons and academies. No code. Drafts, review by another person, versions. See [ADMIN_GUIDE.md](ADMIN_GUIDE.md).
- **Text files** in `content/`, for everything. For people who work with the repository. This page describes them.

## Files

| File | Content |
|---|---|
| `lessons/*.txt` | Lessons with activity and questions, one file per academy |
| `academies.txt`, `tracks.txt` | Order of lessons in academies, modules and the older tracks |
| `skills.txt`, `departments.txt`, `stages.txt`, `careers.txt`, `journeys.txt` | Skills, department paths, career stages, career paths, onboarding |
| `simulations.txt`, `prompts/*.txt`, `templates.txt`, `glossary.txt`, `articles.txt`, `faq.txt`, `sectors.txt` | Practice and reference |
| `library/*.json` | Videos, their questions and the nine cases of earlier releases |
| `sources.txt`, `company.json` | Sources and public company facts, each with the date of the check |

One line holds one text in both languages:

```text
title: Build dependable trust || بناء ثقة يمكن الاعتماد عليها
```

`=== short-id` starts an item. IDs never change: progress is saved under them. `//` starts a comment.

## Parts of a lesson

| Key | Meaning |
|---|---|
| `title`, `summary`, `level`, `skills` | `level` is L1 to L5. `skills` are IDs from `skills.txt` |
| `goal` | What the person can do afterwards, 2 to 4 |
| `why`, `case` | Why it matters, and a situation from the office |
| `idea`, `step` | Ideas and steps, 3 to 6 each |
| `weak`, `strong`, `diff` | Two examples and the difference |
| `mistake`, `tip`, `take` | Common mistakes, tips, three points to remember |
| `do` | One activity: `sort`, `order`, `match`, `spot`, `cards` or `rewrite` |
| `q`, `q multi`, `q order`, `q match` | Questions. `+` right, `-` wrong, `>` step, `=` pair, `?` explanation |
| `apply` | A task at work |
| `pre`, `refs`, `tool`, `keys` | Earlier lesson, sources, named tool, extra search words |
| `review: specialist` | Marks content that an engineer of the company must check |

The closest existing lesson is the best template. `npm run check` names the file and line of every mistake.

## How we write

- Write both languages at the same time. The Arabic is natural Modern Standard Arabic, not a literal translation. Keep common technical terms in English: BIM, RFI, MEP.
- Short sentences, everyday words, one idea at a time. No slogans.
- Situations come from a design office. People, projects and numbers are invented, and no real client or colleague is recognizable.
- Say what a tool can do only when you have checked it. A named tool never means that the company owns it.
- Do not quote standards or codes. Name them, and send the reader to the licensed document.
- AI never appears as the one who approves calculations, compliance, safety or certificates.
- Nothing may look like an approved KAD policy.

## Questions

- A question is a situation with one defensible best answer. Every wrong option is something a reasonable colleague might do.
- Write the right answer first. The build mixes the order in a fixed way.
- Right and wrong options have similar length and detail. The tests stop the build when the longest option is right too often.
- The explanation says why, not only "correct".
- A lesson has at least three questions. A module test draws ten from the pool, a final test twelve.

## Numbers

Use Latin digits in both languages. Write units after the number. In Arabic text put codes such as `A-203` without extra signs; the page protects their direction.

## Review

1. The author runs the checks below.
2. Another person reads both languages.
3. A specialist reads lessons with `review: specialist` and records name and date in the change. After that, the line can be removed.
4. Sources and videos are opened again at least once a year. `npm run verify:sources` looks up all addresses; a person still has to read the page.

Videos stay links. Do not copy a video, transcript or text of another publisher. A video needs a checked title, channel, language and topic before it appears. Permission for formal company training is a question for the publisher.

## Before you send a change

```bash
npm run curriculum
```

```bash
npm run check
```

```bash
npm test
```

```bash
npm run build
```

The browser tests need two extra packages. They are not part of the project, so that a normal installation stays small:

```bash
npm install --no-save playwright@1.63.0 axe-core@4.10.3 && npx playwright install chromium
```

```bash
npm run test:e2e
```
