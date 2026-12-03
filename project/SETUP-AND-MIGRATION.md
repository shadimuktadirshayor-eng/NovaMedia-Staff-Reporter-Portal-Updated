# NovaMedia Portal — setup notes

## Product scope
This repository is a Staff & Reporter Management Portal. It is not a public news website. The public pages are limited to the portal landing page, registration/login, application tracking, and public press-ID verification. Existing reporter report-submission screens are internal portal workflows only.

## Supabase configuration
Set these frontend environment variables in local `.env` and in Vercel:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Never put the Supabase service-role key in frontend environment variables.

## Migration order
Apply all existing files in `supabase/migrations/` in timestamp order. The newest migration added in this update is:

`20261203190000_admin_permissions_and_rpc.sql`

Apply it after the existing migrations. It restores the authenticated execute grants required by RLS helper functions and introduces `admin_update_profile(uuid, jsonb)`, a restricted admin-only RPC for protected profile changes. It also removes table-wide UPDATE from `authenticated` and restores only the existing self-editable profile columns.

If the older migrations have already been applied to a live project, apply only the new migration; do not reset the database.

## Build and deploy

```bash
npm install
npm run typecheck
npm run build
```

Deploy the generated `dist/` folder through Vercel. Configure the Vercel domain under Supabase Authentication → URL Configuration (Site URL and Redirect URLs).

## Important first-login security
Change any seeded or temporary admin/editor passwords immediately. Do not share database passwords or service-role keys in chat or commit them to Git.

## First administrator bootstrap

The repository no longer seeds publicly known default admin/editor passwords. First, register using the email address that should own the portal. Then run this once in Supabase SQL Editor, replacing the email with that exact address:

```sql
UPDATE public.profiles
SET role = 'admin', status = 'approved'
WHERE id = (
  SELECT id FROM auth.users
  WHERE lower(email) = lower('YOUR_ADMIN_EMAIL')
);
```

Confirm exactly one row was updated. Then sign out and sign in again. Create editor/admin invitations from the Admin → Staff invitations screen.
