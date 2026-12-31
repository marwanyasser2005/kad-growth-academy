# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.

## KAD roadmap test branch
Node 22.16+. Use npm ci and npm run dev. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in ignored .env.local or Vercel build variables. The esbuild configuration exports just the two public values. Update the three CSP copies if changing hosts. Open /#/journey. Without configuration or before the migration the picker is a preview. No personal-mode records are imported.

Use a separate test account per person. Sign in via the email link in the same browser. Only after verifying the mailbox can a person submit a cloud profile. Employee requests remain pending. Never map the self-selected job to a privileged role. The roadmap does not issue verified grades or change the Team database. Full lessons and their certificates stay in personal mode. Self-reported milestones are separate. Private PDFs belong to their uploader. No supervisor receives them automatically.

Before any remote changes compare the linked project's existing migration history, auth settings, allowed URLs, storage configuration and functions with the local files. Never overwrite unrelated settings with CLI defaults. Use the authorized test project's dashboard to validate HR decisions and optionally correct job, goal and grade before activation. In an operator session use select public.kad_transition('<journey-id>'::uuid,'employee') for an approved employee request or a confirmed graduate hire. For a confirmed student graduation the target is 'graduate'. No client role can run this operation. Records are preserved under the same auth identity.

The kad-status function verifies the caller using Supabase Auth and reads only that caller's record. Its count is self-reported. Realtime listens for approval updates on the open roadmap. To validate the migration in isolation, install @electric-sql/pglite in a disposable checkout and run node supabase/test-local.mjs. This uses an in-memory Postgres with test stand-ins for the auth and storage schemas, not the hosted database. Run node tests/e2e/roadmap.mjs after a build with Playwright installed for the preview checks.

### Test deployment
The test project schema was provisioned manually through SQL Editor. Reconcile its migration history after authenticating the CLI; do not re-run the CREATE statements on that project. Vercel's build command uses the test project's publishable URL/key as defaults, with configured environment variables taking precedence. These values are public. To change the project, set the VITE variables and update the CSP accordingly. The roadmap's server-record check uses RLS-protected PostgREST directly. The optional kad-status Edge Function can be deployed separately once a project CLI session is available.

## 6.5.0 career profile policy and email repair

The public-site production auth settings must be set in **Authentication → URL Configuration** on the correct project (`medyprhhhivwbfupfrha`): Site URL `https://kad-growth-academy-main.vercel.app/`; add the exact same URL to Redirect URLs. Do not remove other authorized production URLs without reviewing their uses. The localhost fallback shown by an older email means its redirect was not allowed or its link was created with the old Site URL. Request a new message after saving. If the browser already has a valid PKCE verifier, use the same browser for the new link. The revised `supabase/config.jsonc` tracks these settings. Do not push all config defaults over an existing project. Optionally use the provided bilingual `templates/kad-auth.html` body for Confirm signup and Magic Link email templates to deliver both the direct link and a one-time code (`{{ .Token }}`). The registration form supports either. It also includes a temporary same-browser localhost callback recovery for an unexpired PKCE code, without sharing the code outside the login form. The built-in SMTP service is limited; configure company SMTP before a broad rollout.

Apply only `migrations/20261231005500_career_profile_policy.sql` to the already-initialized test project, after checking its history and obtaining owner approval. `node scripts/generate-intake-migration.mjs` generates its exact allowlist from the same application taxonomy. The migration is transactional, adds no new user accounts, retains invalid historical rows, and rejects invalid new or changed profiles. Existing invalid profiles appear as needing review; authorized database operators can correct them with `select public.kad_correct_profile('<journey-id>'::uuid, 'ai-digital_ai-expert', 'junior', 'ai', 'Confirmed by HR');`. This closes the previous profile without deleting it or its milestones. No self-selected title confers any admin role. Confirm employee approvals and graduate transitions explicitly through `kad_transition`. A real HR dashboard for the separate cloud journey table remains future work.

To audit previously accepted inconsistent records as a database operator without changing them:

```sql
select id, path, job, grade, state from public.kad_journeys
where state <> 'closed' and not public.kad_profile_policy_valid(path,job,grade,goal,days);
```

Tests: install PGlite in a disposable checkout as described above and run `node supabase/test-local.mjs`. It verifies every generated rule, rejects invalid direct RPC combinations, forbids client edits and HR-only actions, and checks old records survive a correction. Browser tests mock email link and code verification (no hosted accounts or real email created). The taxonomy should be reviewed by KAD HR against its actual department and grade definitions.

## Own data and deletion

Apply `migrations/20261231200000_own_data.sql` once in the SQL Editor of the project, after the two earlier migrations. It can be run again without harm. It adds one storage rule (people delete their own PDF files) and `kad_delete_account()` (people delete their own account; the profile, the steps and the correction notes go with it). The function refuses while files are left, because files have to go through the storage service.

Check afterwards with a test account of your own: upload a PDF, delete it, then delete the account, and look in **Authentication → Users**. This was tested in PGlite with stand-ins for the auth and storage schemas, not on the hosted project.

A pending employee sees the plan and learns in the browser. The rules for recording steps did not change: they still need an active profile.
