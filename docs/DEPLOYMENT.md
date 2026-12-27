# Deployment

Nothing in this project is live yet. Publishing needs a decision by the company.

| | Static site | Team mode | Team mode with AI |
|---|---|---|---|
| Needs | Any web server or static hosting | A server that is always on, a permanent disk, HTTPS | The same, plus an approved provider |
| Data | In the browser of each person | SQLite file on the server | The same. Requests go to the provider |
| Accounts, reports, reviews | No | Yes | Yes |
| Serverless hosting such as Vercel | Works | **Does not work**: no permanent disk, no permanent process | Does not work |

Default state of the optional parts:

| Part | After installation | Switched on by |
|---|---|---|
| Mentoring, workshops, ideas, directory, documents | On | Administrator can switch each one off |
| AI service, search by meaning | Off | Server settings, then the administrator |
| Email, Teams channel | Off | Server settings, then the administrator |
| Password link by email | Off | Comes with email |
| Private calendar addresses | Off | Administrator |
| Single sign-on | Off | Server settings |

## Personal mode (static site)

```bash
npm ci
```

```bash
npm run build
```

Upload the folder `dist/`. It works on any web server and in any sub-folder. Rules for the server:

- Serve it through HTTPS. Without HTTPS the browser does not allow offline use.
- Send `index.html` and `sw.js` with `Cache-Control: no-cache`. Files in `js/`, `css/`, `fonts/` and `content/` never change under the same name and may be cached for a year.
- Send the headers in `public/_headers`. Netlify and Cloudflare Pages read that file; `vercel.json` holds the same rules for Vercel.
- Restrict access if only employees should see it, for example with the access control of the hosting service. The page asks search engines not to index it, but that is not protection.

In this mode anybody who opens the site can read the answer files. Use Team mode when test results matter.

## Team mode

Needs a server that is always on, a permanent disk, HTTPS and daily backups. Services without a permanent disk, such as serverless functions, lose the data.

### With Docker

Point a domain to the server, then:

```bash
ACADEMY_HOST=academy.example.com docker compose -f deploy/docker-compose.yml up -d --build
```

```bash
docker compose -f deploy/docker-compose.yml exec academy node backend/bootstrap.mjs you@example.com "Your Name"
```

The second command prints a temporary password. The proxy (Caddy) obtains the certificate by itself. The academy runs without root rights, on a read-only file system, and keeps its data in the volume `academy-data`.

### Without Docker

Node.js 22.16 or newer. Copy `.env.example` to `.env` and set at least these values:

| Setting | Value |
|---|---|
| `KAD_DATA_DIR` | Permanent folder outside the project |
| `KAD_ORIGIN` | Public address, `https://academy.example.com` |
| `KAD_COOKIE_SECURE` | `true` |
| `KAD_TRUST_PROXY` | `true` if your own reverse proxy sets `X-Forwarded-For` |

```bash
npm ci && npm run build
```

```bash
npm run team:bootstrap -- you@example.com "Your Name"
```

```bash
npm run team
```

Without a `.env` file Node.js prints ".env not found" and continues. That is fine when the settings come from the environment.

Run the last command as a service, for example with systemd, and let nginx, Caddy or IIS forward HTTPS to `127.0.0.1:3000`. The service stops cleanly on SIGTERM: it finishes open requests and closes the database.

### Optional services

All of them are off until you set them, and each needs approval by the company. See [AI_INTEGRATION.md](AI_INTEGRATION.md) for AI. For single sign-on with Microsoft Entra ID:

1. Register a web application with the redirect address `https://academy.example.com/api/auth/sso/callback`.
2. Set `KAD_OIDC_ISSUER`, `KAD_OIDC_CLIENT_ID` and `KAD_OIDC_CLIENT_SECRET`.
3. Create the accounts in the academy as usual. The first sign-in links an account by its email. Unknown people cannot enter.

This was tested against a local test provider, not against a real Entra ID tenant.

**Email.** Begin with `KAD_MAIL=outbox`. Every message becomes a file in `KAD_DATA_DIR/outbox`, and nothing is sent. Read a few, then set `KAD_MAIL=smtp`, `KAD_SMTP_URL` and `KAD_MAIL_FROM`. In both cases an administrator switches **Send emails to employees** on in **Administration → Features and AI** and can send a test message to the own address. An email names the notice and links to the academy. Comments and learning texts are never part of it.

**Teams.** Create a workflow of the type "Post to a channel when a webhook request is received" and set its address as `KAD_TEAMS_WEBHOOK`. The channel receives new lessons, articles for everybody and workshops, without names.

**Forgotten passwords.** As soon as email is switched on, the sign-in page offers a link by email. It works once, for 30 minutes. Without email, an administrator gives a new temporary password.

**Calendar.** Learning times, mentoring meetings and workshops can be downloaded as calendar files without any connection. An administrator can also allow **private calendar addresses** in **Features and AI**. Outlook then reads due dates, workshops and meetings by itself. The server must be reachable for the calendar service, and the address works without signing in, so it is off by default.

## Before the first employee signs in

- [ ] HTTPS works and `KAD_COOKIE_SECURE` is `true`
- [ ] Daily backup is scheduled and one restore was tested ([BACKUP_AND_RESTORE.md](BACKUP_AND_RESTORE.md))
- [ ] Two people have the administrator role
- [ ] The company has completed [COMPANY_CONFIGURATION.md](COMPANY_CONFIGURATION.md)
- [ ] Legal has approved a privacy notice and a period for keeping data ([PRIVACY.md](PRIVACY.md))
- [ ] The thirteen specialist lessons are reviewed
- [ ] Somebody outside the project has tested the security of the installed service

## Watching the service

`GET /api/health` answers `{"status":"ok"}` when the database can be read. The log on standard output has one line of JSON per API request: time, method, path without IDs, status, duration. It holds no names, texts or addresses. Set `KAD_LOG=off` to stop it.

## Updating

1. Make a backup.
2. Get the new version, then run `npm ci && npm run build` or rebuild the container.
3. Restart the service. It keeps the site in memory, so a new build is visible only after a restart. The database is upgraded at the start, after a copy was made.
4. Open pages offer to reload when they need a file of the old version. Saved work stays.

Going back: stop the service, install the earlier version, and restore the backup or the automatic copy `kad-elevate.before-v8.sqlite`. Work saved after the upgrade is not in it.
