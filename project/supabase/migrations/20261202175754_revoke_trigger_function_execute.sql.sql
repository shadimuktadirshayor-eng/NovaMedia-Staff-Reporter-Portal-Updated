/*
# Revoke EXECUTE on internal trigger functions

1. Purpose
   Security advisor flagged internal SECURITY DEFINER trigger helpers as
   callable by clients via RPC. They are never called by the app; clients
   should not be able to invoke them.

2. Changes
   - Revoke EXECUTE on trigger-only helpers (handle_new_user,
     assign_reporter_id, guard_profile_changes, set_author_name,
     touch_updated_at) from PUBLIC, anon, and authenticated.
   - Keep EXECUTE on verify_reporter for anon + authenticated: it is the
     intentional public QR verification endpoint and returns only public
     columns.
   - Keep EXECUTE on is_admin / is_editor / can_reporter_write for
     authenticated: these run inside RLS policy expressions during
     authenticated queries, which requires the caller to hold EXECUTE.

3. Security
   - Hardening only; no behavior change for the app.
*/

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.assign_reporter_id() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.guard_profile_changes() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_author_name() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.touch_updated_at() FROM PUBLIC, anon, authenticated;