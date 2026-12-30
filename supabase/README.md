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
