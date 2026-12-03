/*
# Storage buckets for the portal

1. Purpose
   - Create the two storage buckets used by the app with access policies.

2. Buckets and access
   - `reporter-photos` (public read, 5 MB limit, images only): reporter
     photographs. Authenticated users may write only inside their own
     {auth.uid()}/ folder.
   - `news-media` (public read, 50 MB limit, images + mp4/webm): photos and
     videos attached to news submissions. Same owner-folder write rule.

3. Important Notes
   - Idempotent: ON CONFLICT / IF NOT EXISTS / DROP POLICY IF EXISTS used
     throughout, so re-running after a timeout is safe.
*/

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('reporter-photos', 'reporter-photos', true, 5242880,
   ARRAY['image/jpeg','image/png','image/webp']::text[]),
  ('news-media', 'news-media', true, 52428800,
   ARRAY['image/jpeg','image/png','image/webp','video/mp4','video/webm']::text[])
ON CONFLICT (id) DO UPDATE
SET file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read reporter photos" ON storage.objects;
CREATE POLICY "Public read reporter photos"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'reporter-photos');

DROP POLICY IF EXISTS "Public read news media" ON storage.objects;
CREATE POLICY "Public read news media"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'news-media');

DROP POLICY IF EXISTS "Users upload own reporter photo" ON storage.objects;
CREATE POLICY "Users upload own reporter photo"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'reporter-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Users upload own news media" ON storage.objects;
CREATE POLICY "Users upload own news media"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'news-media'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Users update own uploads" ON storage.objects;
CREATE POLICY "Users update own uploads"
ON storage.objects FOR UPDATE
TO authenticated
USING ((storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK ((storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Users delete own uploads" ON storage.objects;
CREATE POLICY "Users delete own uploads"
ON storage.objects FOR DELETE
TO authenticated
USING ((storage.foldername(name))[1] = auth.uid()::text);

-- Bootstrap the first administrator manually after registering an account.
-- See SETUP-AND-MIGRATION.md for the safe one-time SQL instruction.
