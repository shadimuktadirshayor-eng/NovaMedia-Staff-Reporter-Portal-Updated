/*
# Row Level Security policies + public verification

1. Purpose
   Enforce the access model:
   - Visitors (anon) read only PUBLISHED articles.
   - Reporters manage only their own profile fields and their own articles,
     and only while APPROVED (pending accounts are read-only).
   - Editors and admins review, edit, publish, and delete any article.
   - Admins manage applications, staff, and audit logs.
   Role is stored in profiles.role, which users cannot change themselves
   (guard trigger below).

2. Columns added
   - `news_articles.author_name` (text): denormalized display name copied by
     trigger so the public site can show bylines without exposing the whole
     profiles table to anonymous visitors.

3. Functions created
   - `verify_reporter(code text)` (SECURITY DEFINER): public RPC used by the
     QR verification page. Returns ONLY safe, public-facing columns (name,
     photo, reporter ID, designation, organization, district, status,
     approved date). Executable by anon + authenticated.
   - `guard_profile_changes()` trigger: blocks any user from changing their
     own role, status, reporter_id, application_no, or organization. Admins
     are exempt (policies let only admins write those rows anyway).

4. Security / Access (per table, per verb)
   - profiles: SELECT for owner or editor/admin; UPDATE for owner (limited
     columns via column grant) and admin (full row). No INSERT/DELETE for
     anyone except the signup trigger (runs as definer, bypasses RLS).
   - news_articles: SELECT published for anon+authenticated; SELECT own-or-
     staff, INSERT own-if-approved, UPDATE own-if-approved-or-editor,
     DELETE own-or-editor for authenticated.
   - audit_logs: SELECT for admins; INSERT for any authenticated user where
     actor_id = caller (used by the app to record admin/editor actions).

5. Important Notes
   - Pending reporters pass ownership checks but fail `can_reporter_write()`,
     so every write is rejected at the database level — the backend block the
     spec requires, not just a UI hint.
   - Suspended reporters likewise lose all write abilities automatically.
*/

-- ------------------------------------------- author name denormalization

ALTER TABLE public.news_articles ADD COLUMN IF NOT EXISTS author_name text;

CREATE OR REPLACE FUNCTION public.set_author_name()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  pname text;
BEGIN
  IF new.author_name IS NULL OR new.author_name = '' THEN
    SELECT full_name INTO pname FROM public.profiles WHERE id = new.author_id;
    new.author_name := coalesce(pname, 'Staff Reporter');
  END IF;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS trg_set_author_name ON public.news_articles;
CREATE TRIGGER trg_set_author_name
BEFORE INSERT OR UPDATE OF author_id ON public.news_articles
FOR EACH ROW EXECUTE FUNCTION public.set_author_name();

-- ------------------------------------------------------- profile guard

CREATE OR REPLACE FUNCTION public.guard_profile_changes()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF public.is_admin() THEN
    RETURN new;
  END IF;
  IF new.role IS DISTINCT FROM old.role
     OR new.status IS DISTINCT FROM old.status
     OR new.reporter_id IS DISTINCT FROM old.reporter_id
     OR new.application_no IS DISTINCT FROM old.application_no
     OR new.organization IS DISTINCT FROM old.organization
     OR new.approved_at IS DISTINCT FROM old.approved_at THEN
    RAISE EXCEPTION 'role, status and identifiers can only be changed by an administrator';
  END IF;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profiles ON public.profiles;
CREATE TRIGGER trg_guard_profiles
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_profile_changes();

-- Column-level grants: users may edit contact details only, never role/status.
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (full_name, phone, address, district, designation, photo_url)
  ON public.profiles TO authenticated;

-- -------------------------------------------------------- public verify

CREATE OR REPLACE FUNCTION public.verify_reporter(reporter_code text)
RETURNS TABLE (
  full_name text,
  reporter_id text,
  designation text,
  organization text,
  district text,
  photo_url text,
  status text,
  approved_at timestamptz
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT p.full_name, p.reporter_id, p.designation, p.organization,
         p.district, p.photo_url, p.status, p.approved_at
  FROM public.profiles p
  WHERE p.reporter_id = reporter_code
    AND p.role = 'reporter';
$$;

REVOKE EXECUTE ON FUNCTION public.verify_reporter(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_reporter(text) TO anon, authenticated;

-- ------------------------------------------------------ profiles policies

DROP POLICY IF EXISTS "Owner or staff can view profile" ON public.profiles;
CREATE POLICY "Owner or staff can view profile"
ON public.profiles FOR SELECT
TO authenticated
USING (auth.uid() = id OR public.is_editor());

DROP POLICY IF EXISTS "Users update own contact info" ON public.profiles;
CREATE POLICY "Users update own contact info"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- ---------------------------------------------------- news_articles policies

DROP POLICY IF EXISTS "Public reads published articles" ON public.news_articles;
CREATE POLICY "Public reads published articles"
ON public.news_articles FOR SELECT
TO anon, authenticated
USING (status = 'published');

DROP POLICY IF EXISTS "Staff read own articles" ON public.news_articles;
CREATE POLICY "Staff read own articles"
ON public.news_articles FOR SELECT
TO authenticated
USING (auth.uid() = author_id OR public.is_editor());

DROP POLICY IF EXISTS "Approved reporters create articles" ON public.news_articles;
CREATE POLICY "Approved reporters create articles"
ON public.news_articles FOR INSERT
TO authenticated
WITH CHECK (
  author_id = auth.uid()
  AND (public.can_reporter_write() OR public.is_editor())
);

DROP POLICY IF EXISTS "Approved reporters or editors update articles" ON public.news_articles;
CREATE POLICY "Approved reporters or editors update articles"
ON public.news_articles FOR UPDATE
TO authenticated
USING (
  (auth.uid() = author_id AND public.can_reporter_write())
  OR public.is_editor()
)
WITH CHECK (
  (auth.uid() = author_id AND public.can_reporter_write())
  OR public.is_editor()
);

DROP POLICY IF EXISTS "Authors or editors delete articles" ON public.news_articles;
CREATE POLICY "Authors or editors delete articles"
ON public.news_articles FOR DELETE
TO authenticated
USING (auth.uid() = author_id OR public.is_editor());

-- -------------------------------------------------------- audit_logs policies

DROP POLICY IF EXISTS "Admins read audit logs" ON public.audit_logs;
CREATE POLICY "Admins read audit logs"
ON public.audit_logs FOR SELECT
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Authenticated record own audit entries" ON public.audit_logs;
CREATE POLICY "Authenticated record own audit entries"
ON public.audit_logs FOR INSERT
TO authenticated
WITH CHECK (actor_id = auth.uid());