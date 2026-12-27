# Team mode

One Node.js process and one SQLite file. No packages to install. Requires Node.js 22.16 or newer (`node:sqlite`, which Node still marks as experimental).

## Roles

| Action | Learner | Manager | Administrator |
|---|---|---|---|
| Learn, take checks, save applications | Yes | Yes | Yes |
| Write evidence and choose to share it | Yes | Yes | Yes |
| See scores, completion and assignments | Own | Direct reports | Everyone |
| Assign units, review shared evidence, download the report | – | Direct reports | Everyone |
| Create, import, edit, deactivate and erase accounts | – | – | Yes |
| Read the activity log | – | – | Yes |

Managers never see application text, private evidence, notes or self-ratings in the application.

## Start

```bash
npm run team:bootstrap -- --email admin@company.example --name "Your Name"
npm run team
```

The first command prints a temporary password once. Sign in at `/#/team`, change it, then add people under **Accounts**: one by one, or with a CSV file (`name,email,role,department,stage,manager_email`). Each person gets a temporary password that opens only the password-change screen.

## Settings

Copy `.env.example` to `.env`, or set the same variables on the server.

| Variable | Meaning |
|---|---|
| `KAD_TEAM_HOST`, `KAD_TEAM_PORT` | Address and port. `PORT` is used when `KAD_TEAM_PORT` is not set |
| `KAD_DATA_DIR` | Permanent folder for the database |
| `KAD_ORIGIN` | Public address. Required behind a proxy that changes the Host header |
| `KAD_COOKIE_SECURE` | `true` behind HTTPS |
| `KAD_TRUST_PROXY` | `true` only behind your own proxy, so that sign-in limits use the real address |

## Security design

- scrypt password hashes with random salts. Sign-in takes the same work for unknown accounts.
- Session tokens are random, stored only as SHA-256 hashes, sent in an HttpOnly SameSite=Strict cookie, and end after 8 hours or 30 idle minutes.
- Every write needs a CSRF token and an allowed Origin.
- 8 failed sign-ins per account and address, or 100 per address, pause sign-in for 15 minutes. Successful sign-ins are not counted. Counters are in memory and restart with the service.
- Correct answers are returned only after a pass or a third attempt. The answers are also inside the public application files, so checks are learning tools, not secure exams.
- Password reset, role change and deactivation end open sessions. The last active administrator cannot be removed.
- **Erase** deletes a deactivated person's data and keeps an anonymous row for old references. Backups still contain it until they expire.
- The activity log is kept in the same database. It is not tamper-proof against someone who controls the server.

Not included: single sign-on, multi-factor authentication, email, HRIS or SCORM links, and an external penetration test.
