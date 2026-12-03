/*
# Advanced status management, QR tokens, news workflow (fixed)

Re-applies the upgrade. The only change from the failed attempt: the old
verify_reporter(text) is dropped first because its return type changed.
All other statements are idempotent.

See the previous attempt's header for the full change list:
six reporter statuses, temporary suspension with auto-restore, ID validity,
QR tokens, news workflow statuses (under_review/approved), status history
table, admin QR regeneration, extended guards.
*/

DROP FUNCTION IF EXISTS public.verify_reporter(text);

-- ------------------------------ profile columns
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS upazila text DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS experience text DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS qr_token uuid UNIQUE DEFAULT gen_random_uuid();
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS id_valid_until date;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS suspension_type text CHECK (suspension_type IN ('temporary','permanent'));
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS suspension_reason text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS suspension_reason_bn text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS suspension_start timestamptz;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS suspension_end timestamptz;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS show_suspension_public boolean NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS internal_notes text;

UPDATE public.profiles SET qr_token = gen_random_uuid() WHERE qr_token IS NULL;

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_status_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_status_check
  CHECK (status IN ('pending','approved','temporarily_suspended','suspended','expired','rejected'));

-- ------------------------------ news columns
ALTER TABLE public.news_articles ADD COLUMN IF NOT EXISTS upazila text DEFAULT '';
ALTER TABLE public.news_articles ADD COLUMN IF NOT EXISTS incident_date date;
ALTER TABLE public.news_articles ADD COLUMN IF NOT EXISTS attachment_url text;

ALTER TABLE public.news_articles DROP CONSTRAINT IF EXISTS news_articles_status_check;
ALTER TABLE public.news_articles ADD CONSTRAINT news_articles_status_check
  CHECK (status IN ('draft','submitted','under_review','approved','published','rejected'));

-- ------------------------------ effective status
CREATE OR REPLACE FUNCTION public.effective_status(
  p_status text, p_susp_end timestamptz, p_valid_until date
)
RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = public
AS $$
  SELECT CASE
    WHEN p_status = 'temporarily_suspended'
         AND p_susp_end IS NOT NULL AND p_susp_end <= now() THEN 'approved'
    WHEN p_status = 'approved'
         AND p_valid_until IS NOT NULL AND p_valid_until < current_date THEN 'expired'
    ELSE p_status
  END;
$$;

CREATE OR REPLACE FUNCTION public.can_reporter_write()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role = 'reporter'
      AND (
        (p.status = 'approved'
         AND (p.id_valid_until IS NULL OR p.id_valid_until >= current_date))
        OR (p.status = 'temporarily_suspended'
            AND p.suspension_end IS NOT NULL AND p.suspension_end <= now())
      )
  );
$$;

-- ------------------------------ public verification
CREATE OR REPLACE FUNCTION public.verify_reporter(reporter_code text)
RETURNS TABLE (
  full_name text,
  reporter_id text,
  designation text,
  organization text,
  district text,
  upazila text,
  photo_url text,
  status text,
  approved_at timestamptz,
  id_valid_until date,
  suspension_type text,
  suspension_end timestamptz,
  suspension_reason_public text,
  suspension_reason_public_bn text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT p.full_name, p.reporter_id, p.designation, p.organization,
         p.district, p.upazila, p.photo_url,
         public.effective_status(p.status, p.suspension_end, p.id_valid_until),
         p.approved_at, p.id_valid_until, p.suspension_type, p.suspension_end,
         CASE WHEN p.show_suspension_public THEN p.suspension_reason END,
         CASE WHEN p.show_suspension_public THEN p.suspension_reason_bn END
  FROM public.profiles p
  WHERE (p.qr_token::text = reporter_code OR p.reporter_id = reporter_code)
    AND p.role = 'reporter';
$$;

REVOKE EXECUTE ON FUNCTION public.verify_reporter(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_reporter(text) TO anon, authenticated;

-- ------------------------------ QR regeneration (admin only)
CREATE OR REPLACE FUNCTION public.admin_regenerate_qr(p_profile uuid)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  new_token uuid;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only administrators can regenerate QR tokens';
  END IF;
  UPDATE public.profiles
  SET qr_token = gen_random_uuid()
  WHERE id = p_profile
  RETURNING qr_token INTO new_token;
  RETURN new_token::text;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_regenerate_qr(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_regenerate_qr(uuid) TO authenticated;

-- ------------------------------ status history
CREATE TABLE IF NOT EXISTS public.status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  old_status text,
  new_status text NOT NULL,
  note text,
  note_bn text,
  actor_id uuid,
  actor_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.status_history ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.status_history TO authenticated;

DROP POLICY IF EXISTS "Admins read status history" ON public.status_history;
CREATE POLICY "Admins read status history"
ON public.status_history FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE OR REPLACE FUNCTION public.log_status_change()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF old.status IS DISTINCT FROM new.status THEN
    INSERT INTO public.status_history
      (profile_id, old_status, new_status, note, actor_id, actor_name)
    VALUES (
      new.id, old.status, new.status,
      coalesce(new.suspension_reason, new.rejection_reason),
      auth.uid(),
      (SELECT full_name FROM public.profiles WHERE id = auth.uid())
    );
  END IF;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_status_change ON public.profiles;
CREATE TRIGGER trg_log_status_change
AFTER UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.log_status_change();

-- ------------------------------ news status guard
CREATE OR REPLACE FUNCTION public.news_status_guard()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF public.is_editor() THEN
    RETURN new;
  END IF;
  IF new.status NOT IN ('draft','submitted') THEN
    RAISE EXCEPTION 'Reporters may only save drafts or submit for review';
  END IF;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS trg_news_status_guard ON public.news_articles;
CREATE TRIGGER trg_news_status_guard
BEFORE INSERT OR UPDATE ON public.news_articles
FOR EACH ROW EXECUTE FUNCTION public.news_status_guard();

-- ------------------------------ profile guard (extended)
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
     OR new.organization IS DISTINCT FROM old.organization
     OR new.qr_token IS DISTINCT FROM old.qr_token
     OR new.id_valid_until IS DISTINCT FROM old.id_valid_until
     OR new.internal_notes IS DISTINCT FROM old.internal_notes
     OR new.suspension_type IS DISTINCT FROM old.suspension_type
     OR new.suspension_reason IS DISTINCT FROM old.suspension_reason
     OR new.suspension_reason_bn IS DISTINCT FROM old.suspension_reason_bn
     OR new.suspension_start IS DISTINCT FROM old.suspension_start
     OR new.suspension_end IS DISTINCT FROM old.suspension_end
     OR new.show_suspension_public IS DISTINCT FROM old.show_suspension_public
     OR new.application_no IS DISTINCT FROM old.application_no
     OR new.reporter_id IS DISTINCT FROM old.reporter_id
     OR new.approved_at IS DISTINCT FROM old.approved_at THEN
    RAISE EXCEPTION 'protected fields can only be changed by an administrator';
  END IF;
  RETURN new;
END;
$$;

-- ------------------------------ grants
GRANT UPDATE (upazila, experience) ON public.profiles TO authenticated;
GRANT UPDATE (upazila, incident_date, attachment_url) ON public.news_articles TO authenticated;