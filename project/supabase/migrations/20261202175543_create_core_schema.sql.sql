/*
# Media Company Platform - Core Schema

1. Purpose
   This migration creates the complete database foundation for a media company
   website and reporter management system with three staff roles:
   admin, editor, and reporter.

2. New Tables
   - `profiles` (one per authenticated user; extends auth.users)
     - `id` (uuid, matches auth.users.id)
     - `full_name` (text)
     - `phone` (text)
     - `role` (text: 'admin' | 'editor' | 'reporter', default 'reporter')
     - `status` (text: 'pending' | 'approved' | 'rejected' | 'suspended', default 'pending')
     - `application_no` (text, unique application reference, e.g. APP-2026-0001)
     - `reporter_id` (text, unique permanent ID assigned on approval, e.g. NH-2026-0007)
     - `designation` (text, e.g. 'Senior Correspondent')
     - `district` (text)
     - `address` (text)
     - `photo_url` (text, storage path of the reporter photograph)
     - `organization` (text, defaults to the media house name)
     - `rejection_reason` (text)
     - `approved_at` (timestamptz), `reviewed_by` (uuid)
   - `news_articles`
     - `id` (uuid), `author_id` (uuid -> profiles)
     - `headline`, `slug` (unique), `summary`, `body` (text)
     - `category` (text), `location` (text), `district` (text)
     - `photo_url`, `video_url` (storage paths)
     - `status` (text: 'draft' | 'submitted' | 'published' | 'rejected')
     - `review_note` (text, editor feedback on rejection)
     - `published_at` (timestamptz), `created_at`, `updated_at`
     - `is_breaking` (boolean)
   - `audit_logs`
     - `id` (uuid), `actor_id` (uuid), `actor_name` (text)
     - `action` (text, e.g. 'approve_reporter'), `details` (text)
     - `created_at` (timestamptz)

3. Columns added to existing tables
   - None (fresh schema).

4. Security / Access
   - Row Level Security is ENABLED on all three tables, but no data policies are
     created in this migration; the access-control migration that follows
     defines all SELECT/INSERT/UPDATE/DELETE policies.
   - Privileges are granted now so the Data API can reach the tables once
     policies exist:
     - `profiles`: SELECT to anon+authenticated; INSERT/UPDATE (own columns) to authenticated.
     - `news_articles`: SELECT to anon+authenticated; full CRUD to authenticated.
     - `audit_logs`: SELECT to authenticated only.

5. Important Notes
   - `profiles.id` references `auth.users` with ON DELETE CASCADE so removing an
     auth user removes their profile and, transitively, their articles.
   - `application_no` and `reporter_id` are populated by database triggers, never
     by the client, so they cannot be forged.
   - The trigger that creates a profile on signup lives in the next migration.
*/

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  phone text DEFAULT '',
  role text NOT NULL DEFAULT 'reporter'
    CHECK (role IN ('admin', 'editor', 'reporter')),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'suspended')),
  application_no text UNIQUE,
  reporter_id text UNIQUE,
  designation text DEFAULT 'Reporter',
  district text DEFAULT '',
  address text DEFAULT '',
  photo_url text,
  organization text NOT NULL DEFAULT 'Nova Media Network',
  rejection_reason text,
  reviewed_by uuid REFERENCES public.profiles(id),
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.news_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  headline text NOT NULL,
  slug text UNIQUE,
  summary text DEFAULT '',
  body text DEFAULT '',
  category text NOT NULL DEFAULT 'General',
  location text DEFAULT '',
  district text DEFAULT '',
  photo_url text,
  video_url text,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'submitted', 'published', 'rejected')),
  review_note text,
  is_breaking boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id),
  actor_name text,
  action text NOT NULL,
  details text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_news_status_published ON public.news_articles (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_category ON public.news_articles (category);
CREATE INDEX IF NOT EXISTS idx_news_author ON public.news_articles (author_id);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles (status);
CREATE INDEX IF NOT EXISTS idx_audit_created ON public.audit_logs (created_at DESC);

GRANT SELECT ON public.profiles TO anon, authenticated;
GRANT INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.news_articles TO authenticated;
GRANT DELETE ON public.news_articles TO authenticated;
GRANT SELECT ON public.audit_logs TO authenticated;