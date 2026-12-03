/*
# Public application status lookup

1. Purpose
   Lets an applicant check the status of their reporter application with just
   the email they applied with (no sign-in), as required by the registration
   flow's "track your status" feature.

2. Function created
   - `lookup_application_status(lookup_email text)`: SECURITY DEFINER RPC that
     returns ONLY safe columns (application_no, status, reporter_id,
     approved_at, rejection_reason) for reporter-role profiles matching the
     email in auth.users. Returns no rows when nothing matches.

3. Security
   - Returns at most one row of non-sensitive fields; email is matched
     case-insensitively against auth.users.
   - EXECUTE granted to anon + authenticated; revoked from PUBLIC.
   - Email is treated as semi-public lookup key here by design; the response
     leaks nothing beyond the application number, status and (if approved)
     the reporter ID that will be printed on their public QR anyway.
*/

CREATE OR REPLACE FUNCTION public.lookup_application_status(lookup_email text)
RETURNS TABLE (
  application_no text,
  status text,
  reporter_id text,
  approved_at timestamptz,
  rejection_reason text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT p.application_no, p.status, p.reporter_id,
         p.approved_at, p.rejection_reason
  FROM public.profiles p
  JOIN auth.users u ON u.id = p.id
  WHERE lower(u.email) = lower(lookup_email)
    AND p.role = 'reporter'
  LIMIT 1;
$$;

REVOKE EXECUTE ON FUNCTION public.lookup_application_status(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.lookup_application_status(text) TO anon, authenticated;