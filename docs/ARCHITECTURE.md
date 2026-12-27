# Architecture

```text
Personal mode   static page  →  localStorage + IndexedDB
Team mode       same page    →  JSON API (Node)  →  SQLite
```

No runtime or build dependencies. Playwright and axe-core are used only by the browser tests.

## Client

| Folder | Role |
|---|---|
| `src/app.mjs` | Router, page events and start-up |
| `src/pages/` | One module per area. Each page is a function that returns HTML |
| `src/ui/` | Shell, shared components, icons |
| `src/core/store.mjs` | The open record, saving, restoring, plan helpers |
| `src/core/state.mjs` | Record shape, migration, validation of imports |
| `src/core/idb.mjs` | Recovery copy in IndexedDB |
| `src/core/team.mjs` | Team session, server merge and the queue of unsent work |
| `src/core/engine.mjs` | Scoring and completion rules, shared with the server |
| `src/data/` | Content. `depth/` holds unit text and questions |

Rules that keep it safe and simple:

- Text from people always passes through `esc()` before it enters HTML.
- Modules share one scope after the build, so top-level names must be unique. `scripts/build.mjs` stops when they are not. Import renaming (`as`) is not supported.
- Updates that arrive on their own use `refreshView()`, which never replaces an open dialog.

## Server

`backend/server.mjs` serves `dist/` and passes `/api/` to `backend/api.mjs`, where every route is listed with its allowed roles. `backend/db.mjs` holds the schema and numbered migrations. Add a new migration to the end of the list; never edit an old one.

## Completion

A unit is complete with confirmed reading, a best score of 80% or more and at least 80 characters of application. The server decides this for team accounts with the same function that the browser uses.
