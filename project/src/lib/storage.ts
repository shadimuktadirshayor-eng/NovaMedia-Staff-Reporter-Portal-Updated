import { supabase } from './supabase';

/**
 * Uploads a media file to a bucket under the signed-in user's own folder
 * (required by storage RLS). Returns the public URL of the uploaded file.
 * `bucket` is limited to the app's two buckets by design.
 */
export async function uploadMedia(
  bucket: 'reporter-photos' | 'news-media',
  userId: string,
  file: File
): Promise<string> {
  const ext = file.name.split('.').pop() || 'bin';
  const path = `${userId}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  if (!data?.publicUrl) throw new Error('Upload succeeded but no URL returned');
  return data.publicUrl;
}

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB (bucket limit)
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB (bucket limit)
