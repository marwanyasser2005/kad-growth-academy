# Team service

One Node.js process and one SQLite file. Start it with `npm run team`; settings are explained in `../.env.example`.

| Path | Role |
|---|---|
| `server.mjs` | HTTP: static files, headers, limits, stopping cleanly |
| `api.mjs` | Sessions, permissions, list of all routes |
| `routes/` | One file per area |
| `lib/` | Roles, settings, content, documents, AI, single sign-on, Excel files |
| `db.mjs`, `migrations.mjs` | Database and its numbered upgrades |
| `security.mjs` | Passwords, tokens, counters |
| `bootstrap.mjs`, `backup.mjs`, `restore.mjs`, `demo.mjs` | Commands, see the main README |

Read more: [architecture](../docs/ARCHITECTURE.md), [deployment](../docs/DEPLOYMENT.md), [security](../docs/SECURITY.md), [database upgrades](../docs/DATABASE_MIGRATION.md).
