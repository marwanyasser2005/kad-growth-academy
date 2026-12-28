# Security

This describes what the software does. It is not a certificate, and nobody outside the project has tested an installed copy yet.

## New after 5.0.1

- Drafts of the knowledge hub never pass `published()` in `backend/lib/reading.mjs`, the one rule for lists, search, workshops and Mentor.
- Views without names need five people, also when a filter could be subtracted from another view. Looks at the successor view and exports are logged.
- `KAD_ENVIRONMENT=production` refuses to start without HTTPS, with insecure cookies, or with data inside the program folder.
- Private data is masked before a request to the AI service, on the server.
- Self-ratings, notes, reflections and private drafts have no route to a manager.

## Accounts and sessions

- Passwords need 12 to 128 characters. Common patterns, names and email addresses are refused. They are stored with scrypt (N 32768, r 8, p 1) and a random salt.
- New accounts and resets get a temporary password that is shown once and must be changed at the first sign-in. Until then every other function is closed.
- A session lasts 8 hours, or 30 minutes without activity. Its key is a random value in an `HttpOnly`, `SameSite=Strict` cookie (`Secure` with HTTPS). The database holds only its hash.
- A new password ends all sessions of that person. A change of role or a deactivated account ends them, too.
- After 8 wrong passwords for one account, or 100 from one address, the sign-in waits for 15 minutes. The answer and its timing do not reveal whether an account exists.
- Single sign-on uses the certified library `openid-client` with PKCE, state and nonce. It opens only accounts that the company created.

There is no second factor for password accounts. Use single sign-on with the company's own rules if you need one.

## Permissions

Everybody is an employee. Seven more roles add rights: mentor, manager, head of department, author, reviewer, HR and learning, administrator. The list is in `backend/lib/roles.mjs`; each route names the right it needs. The server decides; hidden menu items are only a convenience.

| Who | Can see |
|---|---|
| Manager | Learning figures, assignments, and shared evidence and plans of direct reports |
| Head | The same for the department, plus analytics and ideas |
| HR | The same for everybody, plus content, company text and documents |
| Administrator | Accounts, technical settings and the audit log. No learning texts, except in a data export, which the person is told about |

Nobody can review their own evidence, verify their own skill, decide about their own idea or approve a text that they wrote or changed last.

## Requests

- Every change needs a token that is bound to the session (CSRF) and an `Origin` header of the same site.
- Input is checked for type, length and allowed values. All SQL uses parameters. Bodies are limited to 256 KB, with larger limits for settings and lessons (1 MB), content import (8 MB) and documents (14 MB).
- 1,500 API requests per minute and address are allowed.
- The browser receives a strict Content-Security-Policy: own scripts only, no inline scripts, frames only from `youtube-nocookie.com`, no embedding of the academy in other sites. Inline styles are allowed, because charts and progress bars set their size that way.
- Links from people must begin with `https://`. Text is always escaped. Articles allow headings, lists, bold and links, no HTML.

## Tests and answers

In Team mode grading happens on the server. Key files are never sent. The right answers appear after a pass or after the third attempt. In personal mode the keys are part of the public files, because there is no server that could hide them.

## Files and documents

- Only TXT, MD, DOCX and PDF up to 10 MB. The type is checked by content. Archives are limited while they are unpacked, scripts in PDF files are not run.
- Access rules are part of every database query, so a passage that somebody may not read never reaches the search result or the AI service.
- Downloads are sent as attachments and are never opened inside the academy.
- Tables written as CSV or Excel cannot start a formula from text that a person typed.

## AI

See [AI_INTEGRATION.md](AI_INTEGRATION.md). In short: off by default, key only on the server, the text of requests is not stored, document passages are marked as untrusted material, and an answer without a valid reference is not shown.

## Messages

Email and Teams are off by default and need a server setting and a switch. An email says that there is a notice and links to it; comments, evidence and results stay inside. The Teams channel gets company news without names. Passwords are never sent. A password link holds 32 random bytes, works once for 30 minutes, ends every session and is stored only as a fingerprint. The page gives the same answer for known and unknown addresses. The address of the mail server and the webhook stay on the server.

## Calendar addresses

Off by default. Whoever holds the address of a person can read the titles and dates of due lessons, workshops and mentoring meetings, but nothing else, and cannot change anything. Only a fingerprint is stored. A person can replace or remove the address, and it stops working when the account is deactivated. The own log of the academy leaves it out; the log of a proxy in front of it may contain it.

## Data at rest

The database file is readable only by the account that runs the service (mode 600, folder 700). It is **not encrypted** by the academy. Use an encrypted disk and encrypted backups.

## Audit log

Sign-ins, failed sign-ins, changes to accounts, roles and settings, exports, reviews, verified skills, publications and document access are recorded with time and actor. Administrators can read and export the log but cannot change it in the academy. Anyone with access to the database file can. The company sets how long entries are kept, at least 90 days.

## Dependencies

The browser uses no external package. The server needs none; four optional ones serve AI, sign-on, email and PDF files. `npm audit` reported no known vulnerability on 27 December 2026. Repeat it before every release:

```bash
npm audit
```

## Reporting a problem

Write to the administrator of the academy. Do not put details in a public issue. The company should name a contact here: `________________`.

## Tested

`npm test` covers the permission table of every route for every role, sessions, limits, cross-site requests, access between teams, harmful input, key files, upload checks, document rights and exports. These are defensive tests on a local copy. An independent security test of the installed service is still needed.
