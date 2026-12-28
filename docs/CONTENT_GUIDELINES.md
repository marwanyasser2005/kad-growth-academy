# Content guidelines

Two ways to change content:

- **Content studio** in Team mode, for lessons and courses. No code. Drafts, review by another person, versions. See [ADMIN_GUIDE.md](ADMIN_GUIDE.md).
- **Text files** in `content/`, for everything. For people who work with the repository. This page describes them.

## Files

| File | Content |
|---|---|
| `lessons/*.txt` | Lessons with activity and questions, one file per course |
| `academies.txt`, `tracks.txt` | Order of lessons in courses, modules and tracks. The course ids are also the names of their colours in `src/ui/hues.mjs` |
| `specializations.txt` | Professional specializations: two to five courses, colour, career stages, outcomes |
| `videos.txt` | Videos of the courses. Each one belongs to at least one lesson |
| `skills.txt`, `departments.txt`, `stages.txt`, `careers.txt`, `journeys.txt` | Skills, department paths, career stages, career paths, onboarding |
| `simulations.txt`, `prompts/*.txt`, `templates.txt`, `glossary.txt`, `articles.txt`, `faq.txt`, `sectors.txt` | Practice and reference |
| `library/*.json` | The 20 video lessons with their questions, and the nine cases of earlier releases. The certificate of the leadership library needs all of them, so do not add videos here |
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
| `icon` | A name from `public/assets/icons.svg`. It stands on the cover of the lesson and of its videos |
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

## A lesson in the player

The player cuts the same text into screens. No extra writing is needed, but it shows weak texts at once:

- `case` is the first screen. One situation, no introduction.
- `weak` and `strong` become the first guess, without a label. They need a similar length.
- `idea` and `step` appear one by one and are read aloud. Write them so that they make sense without the line before.
- `mistake` and `tip` become the quick round "Do it or avoid it?". A tip names something to do, a mistake something to avoid.

Listen to a new lesson once in each language. A sentence that is hard to follow by ear is too long.

## A video

```text
=== hyatt-regency
youtube: VnvGwFegbC8
source: Tom Scott || Tom Scott
language: en
length: 4:21
checked: 2026-12-28
lessons: epp-change craft-checking
title: The disaster that changed engineering || الكارثة التي غيّرت الهندسة
watch: Who should have asked, and when? || من كان عليه أن يسأل، ومتى؟
```

- The first lesson decides the course, the colour and the symbol.
- `checked` is the day on which title, publisher and length were looked up on YouTube. Use the upload of the original publisher, never a copy by somebody else.
- `watch` is our own hint. It asks about the content and claims nothing that you have not seen.
- `npm run verify:sources -- video` looks up every video again.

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

Videos stay links. Do not copy a video, transcript or text of another publisher. A video needs a checked title, channel, length, language and topic before it appears. When somebody of KAD has watched one in full, write name and date into the change and tell HR; the page says that this review is still missing. Permission for formal company training is a question for the publisher.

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
