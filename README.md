# KAD ELEVATE Academy

منصة تعلّم وتطوير مهني ثنائية اللغة لموظفي كاد ديزاينز (Kader & Associates Designs).
**تعلّم. طبّق. ارتقِ.** · Learn. Apply. Elevate.

12 كورسًا في 160 درسًا قصيرًا، و7 تخصصات مهنية، و136 فيديو، و567 سؤالًا، و19 محاكاة، و78 أمرًا جاهزًا للذكاء الاصطناعي، و27 نموذج عمل، و26 مسار قسم. كل نص موجود بالعربية والإنجليزية.

كل درس يعمل كعرض تفاعلي قصير مع فيديوهات مختارة، وكل مسار وكورس وتخصص ينتهي بشهادة.

**6.2 Staff Pilot:** [دليل الإعداد والمسارات والتجربة السحابية](docs/STAFF_PILOT_AR.md).

- دليل الموظف: [docs/EMPLOYEE_GUIDE.md](docs/EMPLOYEE_GUIDE.md)
- دليل المدير: [docs/MANAGER_GUIDE.md](docs/MANAGER_GUIDE.md)
- دليل مسؤول النظام: [docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md)
- دليل الموارد البشرية: [docs/HR_GUIDE.md](docs/HR_GUIDE.md)
- برنامج القيادة والتجربة 90 يومًا: [docs/LEADERSHIP_PROGRAM.md](docs/LEADERSHIP_PROGRAM.md)
- تشغيل الخادم على Windows أو Linux: [docs/OPERATIONS.md](docs/OPERATIONS.md)
- ما الذي تحتاجه المنصة من الشركة: [docs/COMPANY_CONFIGURATION.md](docs/COMPANY_CONFIGURATION.md)

## Two ways to run it

| | Personal mode | Team mode |
|---|---|---|
| For | One person, no account | A company with accounts |
| Needs | Any web server for static files | One Node.js process and a disk |
| Records | In the browser of the learner | On the company server |
| Adds | – | Assignments, evidence reviews, verified skills, company knowledge, workshops, mentoring, ideas, reports, content studio. Optional and off by default: AI, single sign-on, email, Teams |

## Start on your computer

Requires [Node.js](https://nodejs.org) 22.16 or newer. On Windows, double-click `START-WINDOWS.cmd`. Otherwise:

```bash
npm ci
```

```bash
npm run build
```

```bash
npm start
```

Open http://localhost:4173. While you change files, use `npm run dev` instead: it rebuilds after every change.

## Try Team mode with invented people

```bash
npm run team:demo -- tmp/demo
```

```bash
KAD_DATA_DIR=tmp/demo npm run team
```

Open http://localhost:3000 and sign in as `hr@example.com`, `manager@example.com`, `employee@example.com`, `author@example.com`, `head@example.com` or `admin@example.com`. The first command prints the password. For a real installation read [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Local site that rebuilds when a file changes |
| `npm run build` | Writes the finished site to `dist/` |
| `npm start` | Serves `dist/` in personal mode |
| `npm run check` | Checks code, all content and the settings example |
| `npm run curriculum` | Writes the curriculum map from the content |
| `npm test` | Tests of content, rules, server and upgrades (about 6 seconds) |
| `npm run test:e2e` | Browser, layout and accessibility tests. Needs `playwright` and `axe-core`, see [CONTRIBUTING](docs/CONTENT_GUIDELINES.md#before-you-send-a-change) |
| `npm run team` | Team mode on port 3000 |
| `npm run team:bootstrap -- you@example.com "Your Name"` | Creates the first administrator |
| `npm run team:backup` | Checked copy of the live database |
| `npm run team:restore -- file.sqlite --yes` | Puts a backup in place |
| `npm run team:demo -- folder` | Fills an empty folder with invented people |
| `npm run verify:sources` | Looks up all source pages and videos. Needs an internet connection |

## Where things are

```
content/    All lessons, questions, videos, specializations, prompts, glossary and company facts as plain text files
src/        The browser application: core (rules, no page), ui (building blocks), pages, styles
backend/    Team mode: server, database, routes, optional AI, documents and single sign-on
scripts/    Build, local server and checks
tests/      Unit, server and browser tests
docs/       Guides and reports
```

## Documentation

| For | Documents |
|---|---|
| People who use it | [Employee guide](docs/EMPLOYEE_GUIDE.md) · [Manager guide](docs/MANAGER_GUIDE.md) · [HR guide](docs/HR_GUIDE.md) · [Leadership program and pilot](docs/LEADERSHIP_PROGRAM.md) · [KPI dictionary](docs/KPI_DICTIONARY.md) · [AI usage guidelines](docs/AI_USAGE_GUIDELINES.md) |
| People who run it | [Administrator guide](docs/ADMIN_GUIDE.md) · [Running the service](docs/OPERATIONS.md) · [Integrations](docs/INTEGRATIONS.md) · [Deployment](docs/DEPLOYMENT.md) · [Backup and restore](docs/BACKUP_AND_RESTORE.md) · [Database upgrades](docs/DATABASE_MIGRATION.md) · [Company configuration](docs/COMPANY_CONFIGURATION.md) · [AI integration](docs/AI_INTEGRATION.md) |
| People who write content | [Content guidelines](docs/CONTENT_GUIDELINES.md) · [Curriculum map](docs/CURRICULUM_MAP.md) · [Skills framework](docs/SKILLS_FRAMEWORK.md) · [Research and sources](docs/RESEARCH_SOURCES.md) |
| People who develop it | [Architecture](docs/ARCHITECTURE.md) · [Design system](docs/DESIGN_SYSTEM.md) · [Security](docs/SECURITY.md) · [Privacy](docs/PRIVACY.md) |
| Status | [Changelog](CHANGELOG.md) · [Release readiness](docs/RELEASE_READINESS.md) · [Quality report](docs/QA_REPORT.md) · [Known limitations](docs/KNOWN_LIMITATIONS.md) · [Progress](docs/PROGRESS.md) |

## Please note

The academy is not an official KAD policy, not an accredited training provider and not a source of engineering approval. Departments, career stages and skill targets are proposals until the company confirms them. Thirteen lessons are marked for review by a technical specialist. Names, logo and trademark belong to KADesigns; see [LICENSE-NOTICE.md](LICENSE-NOTICE.md).
