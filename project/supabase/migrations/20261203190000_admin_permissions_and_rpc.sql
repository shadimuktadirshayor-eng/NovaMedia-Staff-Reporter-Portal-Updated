-- Keep temporary-suspension expiry and ID expiry consistent across the UI,
-- write policies, and public QR verification. The previous effective_status
-- function was marked IMMUTABLE even though it reads the current date/time.
CREATE OR REPLACE FUNCTION public.effective_status(
  p_status text,
  p_susp_end timestamptz,
  p_valid_until date
)
RETURNS text
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT CASE
    WHEN p_status = 'temporarily_suspended'
         AND p_susp_end IS NOT NULL AND p_susp_end <= now()
      THEN CASE WHEN p_valid_until IS NOT NULL AND p_valid_until < current_date
                THEN 'expired' ELSE 'approved' END
    WHEN p_status = 'approved'
         AND p_valid_until IS NOT NULL AND p_valid_until < current_date
      THEN 'expired'
    ELSE p_status
  END;
$$;

CREATE OR REPLACE FUNCTION public.can_reporter_write()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role = 'reporter'
      AND (
        (p.status = 'approved'
          AND (p.id_valid_until IS NULL OR p.id_valid_until >= current_date))
        OR
        (p.status = 'temporarily_suspended'
          AND p.suspension_end IS NOT NULL
          AND p.suspension_end <= now()
          AND (p.id_valid_until IS NULL OR p.id_valid_until >= current_date))
      )
  );
$$;

-- Serialize ID allocation to avoid duplicate APP/RPT references when
-- multiple registrations or approvals happen concurrently.
CREATE OR REPLACE FUNCTION public.generate_application_no()
RETURNS text
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_year text := to_char(now(), 'YYYY');
  next_number integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('novamedia-application-' || current_year));
  SELECT coalesce(max(substring(application_no from '[0-9]+$')::integer), 0) + 1
    INTO next_number
  FROM public.profiles
  WHERE application_no LIKE 'APP-' || current_year || '-%';
  RETURN 'APP-' || current_year || '-' || lpad(next_number::text, 4, '0');
END;
$$;

CREATE OR REPLACE FUNCTION public.generate_reporter_id()
RETURNS text
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_year text := to_char(now(), 'YYYY');
  next_number integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('novamedia-reporter-' || current_year));
  SELECT coalesce(max(substring(reporter_id from '[0-9]+$')::integer), 0) + 1
    INTO next_number
  FROM public.profiles
  WHERE reporter_id LIKE 'RPT-' || current_year || '-%';
  RETURN 'RPT-' || current_year || '-' || lpad(next_number::text, 4, '0');
END;
$$;

-- Only approved reporter accounts receive reporter IDs; invited admins and
-- editors must not be issued reporter credentials.
CREATE OR REPLACE FUNCTION public.assign_reporter_id()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF new.role = 'reporter' AND new.status = 'approved' AND new.reporter_id IS NULL THEN
    new.reporter_id := public.generate_reporter_id();
    new.approved_at := coalesce(new.approved_at, now());
  END IF;
  RETURN new;
END;
$$;

-- Secure admin profile management and restore helper function permissions.

-- Capture the full application form in auth metadata so signup works even
-- when email confirmation is enabled and no authenticated session is issued.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  invited_role text;
  desired_role text;
BEGIN
  desired_role := nullif(lower(trim(coalesce(new.raw_user_meta_data->>'requested_role', ''))), '');
  IF desired_role IN ('admin', 'editor') THEN
    SELECT role INTO invited_role
    FROM public.staff_invitations
    WHERE lower(email) = lower(new.email)
      AND desired_role = staff_invitations.role
      AND used_at IS NULL
    LIMIT 1;
    IF invited_role IS NOT NULL THEN
      UPDATE public.staff_invitations
      SET used_at = now(), used_by = new.id
      WHERE lower(email) = lower(new.email)
        AND role = invited_role
        AND used_at IS NULL;
      desired_role := invited_role;
    ELSE
      desired_role := 'reporter';
    END IF;
  ELSE
    desired_role := 'reporter';
  END IF;

  INSERT INTO public.profiles (
    id, full_name, phone, address, district, upazila,
    designation, experience, role, status
  ) VALUES (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    coalesce(new.raw_user_meta_data->>'address', ''),
    coalesce(new.raw_user_meta_data->>'district', ''),
    coalesce(new.raw_user_meta_data->>'upazila', ''),
    coalesce(new.raw_user_meta_data->>'designation', 'Staff Reporter'),
    coalesce(new.raw_user_meta_data->>'experience', ''),
    desired_role,
    CASE WHEN desired_role IN ('admin', 'editor') THEN 'approved' ELSE 'pending' END
  );

  UPDATE public.profiles
  SET application_no = public.generate_application_no()
  WHERE id = new.id AND application_no IS NULL;
  RETURN new;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- Admin actions are performed through a SECURITY DEFINER RPC rather than
-- granting unrestricted UPDATE access to the profiles table.

GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_editor() TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_reporter_write() TO authenticated;

-- Remove any table-wide UPDATE grant that may have been added during manual
-- troubleshooting. Existing column-level grants for a user's own profile
-- fields remain in place.
REVOKE UPDATE ON TABLE public.profiles FROM authenticated;
GRANT UPDATE (full_name, phone, address, district, designation, photo_url, upazila, experience)
  ON TABLE public.profiles TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_update_profile(
  p_profile_id uuid,
  p_updates jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  allowed_keys text[] := ARRAY[
    'role', 'status', 'district', 'upazila', 'designation',
    'id_valid_until', 'rejection_reason', 'suspension_type',
    'suspension_reason', 'suspension_reason_bn', 'suspension_start',
    'suspension_end', 'show_suspension_public', 'organization',
    'internal_notes'
  ];
  supplied_key text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501';
  END IF;

  IF p_updates IS NULL OR jsonb_typeof(p_updates) <> 'object' THEN
    RAISE EXCEPTION 'Invalid update payload';
  END IF;

  FOR supplied_key IN SELECT jsonb_object_keys(p_updates)
  LOOP
    IF NOT supplied_key = ANY(allowed_keys) THEN
      RAISE EXCEPTION 'Field is not editable through this operation: %', supplied_key;
    END IF;
  END LOOP;

  IF p_updates ? 'role' AND coalesce(p_updates->>'role', '') NOT IN ('admin', 'editor', 'reporter') THEN
    RAISE EXCEPTION 'Invalid role';
  END IF;

  IF p_updates ? 'status' AND coalesce(p_updates->>'status', '') NOT IN
    ('pending', 'approved', 'temporarily_suspended', 'suspended', 'expired', 'rejected') THEN
    RAISE EXCEPTION 'Invalid account status';
  END IF;

  IF p_updates ? 'role' AND p_profile_id = auth.uid() AND p_updates->>'role' <> 'admin' THEN
    RAISE EXCEPTION 'You cannot remove your own administrator role';
  END IF;

  IF p_updates ? 'role'
     AND p_updates->>'role' <> 'admin'
     AND EXISTS (SELECT 1 FROM public.profiles WHERE id = p_profile_id AND role = 'admin')
     AND (SELECT count(*) FROM public.profiles WHERE role = 'admin') <= 1 THEN
    RAISE EXCEPTION 'The last administrator cannot be demoted';
  END IF;

  UPDATE public.profiles AS p
  SET
    role = CASE WHEN p_updates ? 'role' THEN p_updates->>'role' ELSE p.role END,
    status = CASE
      WHEN p_updates ? 'status' THEN p_updates->>'status'
      WHEN p_updates ? 'role' AND p_updates->>'role' IN ('admin', 'editor') THEN 'approved'
      ELSE p.status
    END,
    district = CASE WHEN p_updates ? 'district' THEN coalesce(p_updates->>'district', '') ELSE p.district END,
    upazila = CASE WHEN p_updates ? 'upazila' THEN coalesce(p_updates->>'upazila', '') ELSE p.upazila END,
    designation = CASE WHEN p_updates ? 'designation' THEN coalesce(p_updates->>'designation', '') ELSE p.designation END,
    id_valid_until = CASE WHEN p_updates ? 'id_valid_until' THEN nullif(p_updates->>'id_valid_until', '')::date ELSE p.id_valid_until END,
    rejection_reason = CASE WHEN p_updates ? 'rejection_reason' THEN p_updates->>'rejection_reason' ELSE p.rejection_reason END,
    suspension_type = CASE WHEN p_updates ? 'suspension_type' THEN p_updates->>'suspension_type' ELSE p.suspension_type END,
    suspension_reason = CASE WHEN p_updates ? 'suspension_reason' THEN p_updates->>'suspension_reason' ELSE p.suspension_reason END,
    suspension_reason_bn = CASE WHEN p_updates ? 'suspension_reason_bn' THEN p_updates->>'suspension_reason_bn' ELSE p.suspension_reason_bn END,
    suspension_start = CASE WHEN p_updates ? 'suspension_start' THEN nullif(p_updates->>'suspension_start', '')::timestamptz ELSE p.suspension_start END,
    suspension_end = CASE WHEN p_updates ? 'suspension_end' THEN nullif(p_updates->>'suspension_end', '')::timestamptz ELSE p.suspension_end END,
    show_suspension_public = CASE WHEN p_updates ? 'show_suspension_public' THEN (p_updates->>'show_suspension_public')::boolean ELSE p.show_suspension_public END,
    organization = CASE WHEN p_updates ? 'organization' THEN coalesce(p_updates->>'organization', '') ELSE p.organization END,
    internal_notes = CASE WHEN p_updates ? 'internal_notes' THEN p_updates->>'internal_notes' ELSE p.internal_notes END
  WHERE p.id = p_profile_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_profile(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_profile(uuid, jsonb) TO authenticated;
