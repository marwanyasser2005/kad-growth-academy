# Research and sources

Date of all checks: 27 December 2026, videos and brand red 28 December 2026.

## What is known about KADesigns

Read on the company website. Numbers are statements of the company and were not checked elsewhere.

| Fact | Page |
|---|---|
| Founded 2002, offices in Nasr City (Cairo) and Business Bay (Dubai) | `/about`, `/contact` |
| More than 120 team members and 100 projects | `/about` |
| Services: architecture, urban and master planning, MEP, landscape, interior design, infrastructure, project management, site supervision, visual impact and tourism planning, urban economics and real estate consulting | `/about` |
| Vision: "We set the benchmark of quality, efficiency, and creativity in the design and engineering profession." | `/about` |
| Code of conduct derived from the UIA and AIA codes | `/about` |
| Public projects and their groups | `/projects` |
| Colours of the website | Read from its style sheet. The red `#BE1E2D` is named "Brand Red" there |

**Not public, therefore not stated anywhere:** organisation chart, job titles and grades, internal policies, software and AI tools in use, ISO or BIM certification, training budgets, skill targets.

| Kind of information in the academy | How it is marked |
|---|---|
| Public fact | With a link on the page "The company" |
| Service that the website names | Department with status "Published" |
| Proposal of the academy | Department or target marked "Proposed" |
| Set by the company | "Confirmed" after HR ticked it |
| Invented example | Neutral names; demo accounts end in `@example.com` |

## Professional sources

28 addresses are in `content/sources.txt` and on the page **Sources**, each with its state:

- **opened**: the page was read (3, all of KADesigns).
- **search**: the address was found on the publisher's own website through a web search. The page itself was not opened, because the workspace had no access to these websites. A content editor should open them once.

They cover the RIBA Plan of Work, ISO 19650, openBIM, IFC and BCF, GIS, Primavera P6, Power Query, Power Automate, n8n, root cause analysis, psychological safety, the NIST AI Risk Management Framework, OWASP on prompt injection, the help pages of ChatGPT, Copilot, Claude and Gemini, and CISA on account security.

The lessons use general professional knowledge in their own words. They do not quote standards. Statements about a software product can become outdated with every release, so these lessons say where to look.

## Links that were checked

The addresses of the company and its projects answered with status 200. Four project links of an earlier draft were wrong and were corrected from the list on the company website.

To look up everything again from a computer with internet access:

```bash
npm run verify:sources
```

It asks every address, reads the public title of all videos, and writes `tmp/source-check.json`. With `-- video` it looks up the videos only. It cannot judge content, captions or licences.

## Videos

The academy links 136 public videos and copies none: 20 with a quiz in the leadership library (`content/library/videos.json`) and 116 that belong to lessons (`content/videos.txt`). 40 are in Arabic, 96 in English. 110 of the 160 lessons have at least one.

**How they were chosen.** By the topic of a lesson, from the channel of the original publisher: Edraak, TED, TED-Ed and TEDx Talks, Harvard Business Review, IBM Technology, Google Cloud, Autodesk, The B1M, Practical Engineering, 30X40 Design Workshop, the national cyber security agencies of Saudi Arabia, Qatar and the United States, and others. Copies by other channels were left out.

**What was checked on 28 December 2026.** The oEmbed service of YouTube answered for all 136: the video exists, it may be embedded, and title and publisher are the ones that the academy shows. The length was read from the search results of YouTube.

**What was not checked.** Nobody has watched the videos in full for KAD. Captions, playback inside the company network, and permission for formal training are open. Every video page says so. The hints under *What to look for* are our own questions, not a summary by the publisher.

Titles in the other language are our translation. One publisher changed its name since the first check: *Think Fast Talk Smart*, formerly listed as Stanford GSB. Twelve further candidates stay unpublished in `content/library/video-candidates.json`; eight others from that list passed the look-up and are now part of lessons.

## Repeat

Company facts and tool lessons once a year, sources before every larger release. Record the date in the file that you change.
