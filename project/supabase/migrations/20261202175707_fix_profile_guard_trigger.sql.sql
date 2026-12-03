/*
# Fix profile guard trigger

1. Purpose
   The `guard_profile_changes` trigger blocked legitimate server-side updates
   (signup application-number generation, bootstrap staff promotion) because
   those run without a user session. It also redundantly checked columns that
   column-level grants already protect.

2. Changes
   - `guard_profile_changes()` now allows updates when there is no user
     session (`auth.uid() IS NULL`): those are server trigger contexts only;
     client requests always carry a session and cannot reach this path.
   - Drops `application_no` / `reporter_id` / `approved_at` from the guard:
     clients can never write those columns (column-level UPDATE grant covers
     only contact fields), while system triggers must set them.

3. Security
   - No policy changes. Role and status remain admin-only writable.
*/

CREATE OR REPLACE FUNCTION public.guard_profile_changes()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN new;
  END IF;
  IF new.role IS DISTINCT FROM old.role
     OR new.status IS DISTINCT FROM old.status
     OR new.organization IS DISTINCT FROM old.organization THEN
    RAISE EXCEPTION 'role and status can only be changed by an administrator';
  END IF;
  RETURN new;
END;
$$;