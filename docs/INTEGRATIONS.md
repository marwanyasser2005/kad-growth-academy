# Integrations

Every connection is **off** after installation. Each one needs a server setting and, where people are affected, a switch by an administrator. The academy is complete without them.

| Connection | What it does | What leaves the server | Switch on | Switch off and go back | Tested with |
|---|---|---|---|---|---|
| Email (SMTP, also Microsoft 365) | Notices, forgotten passwords | Address, title of the notice, link. No comments, no learning texts | `KAD_MAIL=outbox`, read the files, then `smtp`, `KAD_SMTP_URL`, `KAD_MAIL_FROM`; then *Features and AI* | Switch off in *Features and AI*, or remove `KAD_MAIL`. Waiting messages are not sent | A local mail stand-in |
| Teams channel | News for everybody: lessons, articles, workshops | Title and link. No names | `KAD_TEAMS_WEBHOOK`, then *Features and AI* | Remove the address and the workflow in Teams | A local web stand-in |
| Single sign-on (Entra ID or another OpenID Connect service) | Signing in with the company account. Accounts are still created in the academy | Nothing about learning. The service learns that somebody signed in | `KAD_OIDC_ISSUER`, `KAD_OIDC_CLIENT_ID`, `KAD_OIDC_CLIENT_SECRET`, `KAD_ORIGIN` | Remove the three values. Passwords keep working | A local OpenID service with signed tokens |
| Calendar files | One file for a workshop, a meeting or learning time | Nothing. The person opens the file | Always there | – | Automatic format checks |
| Private calendar address | Outlook reads due dates and sessions | Titles and dates, to whoever has the address | *Features and AI* | Switch off: all addresses stop at once | Automatic tests |
| AI service | See [AI_INTEGRATION.md](AI_INTEGRATION.md) | The question and the chosen passages. Email addresses, phone numbers, long numbers and passwords are taken out | `KAD_AI_*`, then *Features and AI* | Switch off: no request leaves the server from that moment | Local stand-ins for both formats |
| Quality figures | CSV from the quality team | Nothing. Import only | *Company view → Quality of work* | Delete the entries | Automatic tests |

**Not connected, on purpose.** There is no access to SharePoint, OneDrive, mailboxes, calendars or people lists of Microsoft 365. Links to files in SharePoint can be added to articles and lessons; SharePoint then checks the rights.

**What a real connection still needs from KAD.** A test tenant or mailbox, the approval of IT, and one trial per connection in the staging installation. No test in this project has talked to a real Microsoft, mail or AI service.

**Secrets** stand only in the settings file of the server. They never appear in the page, the log or a backup.
