/*
# Enable RLS and tighten grants

1. Purpose
   The schema migration granted Data API privileges but did not enable Row
   Level Security on the three core tables, so until now every row was
   readable/writable by anyone. This migration locks everything down.

2. Security changes
   - ENABLE RLS on `profiles`, `news_articles`, `audit_logs`.
   - Revoke the default broad grants (anon currently has full CRUD on all
     tables) and re-grant the minimum:
     - profiles: SELECT to authenticated (owner-or-staff policy); UPDATE
       restricted to contact columns for authenticated. No INSERT or DELETE
       for clients — profile rows are created by the signup trigger only.
       No anon access at all (public pages use published articles +
       verify_reporter RPC, not the profiles table).
     - news_articles: SELECT to anon + authenticated (public reads published
       only); INSERT/UPDATE/DELETE to authenticated only.
     - audit_logs: SELECT + INSERT to authenticated only (policies limit
       reads to admins, inserts to the actor's own entries).
     - staff_invitations: revoke anon access entirely.
   - Revoke EXECUTE on internal generator functions from anon (not needed by
     the client; they run inside SECURITY DEFINER triggers).

3. Data changes
   - None. No columns, rows, or types are modified.
*/

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- profiles: drop broad grants, re-grant minimal
REVOKE ALL ON public.profiles FROM anon;
REVOKE INSERT, DELETE ON public.profiles FROM authenticated;
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name, phone, address, district, designation, photo_url)
  ON public.profiles TO authenticated;

-- news_articles: public read, authenticated writes
REVOKE ALL ON public.news_articles FROM anon;
GRANT SELECT ON public.news_articles TO anon, authenticated;
REVOKE ALL ON public.news_articles FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_articles TO authenticated;

-- audit_logs: authenticated only
REVOKE ALL ON public.audit_logs FROM anon;
REVOKE ALL ON public.audit_logs FROM authenticated;
GRANT SELECT, INSERT ON public.audit_logs TO authenticated;

-- staff_invitations: authenticated only (policies already admin-scoped)
REVOKE ALL ON public.staff_invitations FROM anon;

-- internal generators are trigger-only helpers
REVOKE EXECUTE ON FUNCTION public.generate_application_no() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.generate_reporter_id() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.generate_slug(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_editor() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.can_reporter_write() FROM PUBLIC, anon;