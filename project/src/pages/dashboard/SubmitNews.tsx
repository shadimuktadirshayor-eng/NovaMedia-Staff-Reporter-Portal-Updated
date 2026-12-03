import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { uploadMedia, MAX_PHOTO_BYTES, MAX_VIDEO_BYTES } from '@/lib/storage';
import { Alert } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { NEWS_CATEGORIES, DISTRICTS, type ArticleStatus } from '@/lib/types';

export function SubmitNews() {
  const { profile } = useAuth();
  const { lang } = useI18n();
  const navigate = useNavigate();
  const [headline, setHeadline] = useState('');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<string>(NEWS_CATEGORIES[0]);
  const [location, setLocation] = useState('');
  const [incidentDate, setIncidentDate] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [video, setVideo] = useState<File | null>(null);
  const [attachment, setAttachment] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!profile) return null;
  const canWrite = profile.status === 'approved';
  const authorId = profile.id;
  const reporterDistrict = profile.district;
  const reporterUpazila = profile.upazila;
  const label = (en: string, bn: string) => (lang === 'bn' ? bn : en);

  async function handleAction(status: ArticleStatus) {
    setError(null);
    if (!headline.trim()) {
      setError(label('Please write a headline first.', 'আগে একটি শিরোনাম লিখুন।'));
      return;
    }
    if (photo && photo.size > MAX_PHOTO_BYTES) {
      setError(label('Photo must be smaller than 5 MB.', 'ছবি ৫ এমবি-এর কম হতে হবে।'));
      return;
    }
    if (video && video.size > MAX_VIDEO_BYTES) {
      setError(label('Video must be smaller than 50 MB.', 'ভিডিও ৫০ এমবি-এর কম হতে হবে।'));
      return;
    }
    setBusy(true);
    try {
      const payload: Record<string, unknown> = {
        author_id: authorId,
        headline: headline.trim(),
        summary: summary.trim(),
        body: body.trim(),
        category,
        location: location.trim(),
        district: reporterDistrict,
        upazila: reporterUpazila,
        incident_date: incidentDate || null,
        status,
      };
      if (photo)
        payload.photo_url = await uploadMedia('news-media', authorId, photo);
      if (video)
        payload.video_url = await uploadMedia('news-media', authorId, video);
      if (attachment)
        payload.attachment_url = await uploadMedia('news-media', authorId, attachment);

      const { error: insertError } = await supabase
        .from('news_articles')
        .insert(payload);
      if (insertError) throw insertError;
      navigate('/dashboard/submissions');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : label('Could not save the story.', 'সংবাদটি সংরক্ষণ করা যায়নি।')
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-brand-950">
        {label('Submit Report', 'প্রতিবেদন জমা দিন')}
      </h1>

      {!canWrite && (
        <div className="mt-4">
          <Alert kind="warning">
            <strong className="flex items-center gap-2">
              <Lock className="h-4 w-4" />
              {label(
                'Locked until approved',
                'অনুমোদন না হওয়া পর্যন্ত লক করা আছে'
              )}
            </strong>
            {label(
              'Your account is not active yet. You can fill in the form, but saving and submitting are blocked at the database level until an administrator approves you.',
              'আপনার অ্যাকাউন্ট এখনো সক্রিয় নয়। ফর্ম পূরণ করতে পারবেন, তবে অ্যাডমিন অনুমোদন না করা পর্যন্ত সংরক্ষণ ও জমা দেওয়া ডেটাবেসে ব্লক থাকবে।'
            )}
          </Alert>
        </div>
      )}

      <form
        className="mt-6 space-y-5 rounded-xl bg-white p-6 shadow-sm"
        onSubmit={(e) => e.preventDefault()}
      >
        {error && <Alert kind="error">{error}</Alert>}

        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            {label('Headline *', 'শিরোনাম *')}
          </span>
          <input
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-lg font-semibold focus:border-brand-600 focus:outline-none"
            placeholder={label('Write the story headline…', 'সংবাদের শিরোনাম লিখুন…')}
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            {label('Summary', 'সারসংক্ষেপ')}
          </span>
          <textarea
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-brand-600 focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            {label('Full article', 'সম্পূর্ণ প্রতিবেদন')}
          </span>
          <textarea
            rows={10}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-brand-600 focus:outline-none"
          />
        </label>

        <div className="grid gap-5 sm:grid-cols-3">
          <label className="block">
            <span className="text-sm font-medium text-slate-700">
              {label('Category', 'বিভাগ')}
            </span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              {NEWS_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">
              {label('District', 'জেলা')}
            </span>
            <select
              value={reporterDistrict || DISTRICTS[0]}
              disabled
              className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2"
            >
              <option>{reporterDistrict || DISTRICTS[0]}</option>
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">
              {label('Incident date', 'ঘটনার তারিখ')}
            </span>
            <input
              type="date"
              value={incidentDate}
              onChange={(e) => setIncidentDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
        </div>

        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            {label('Location', 'স্থান')}
          </span>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        <div className="grid gap-5 sm:grid-cols-3">
          <label className="block">
            <span className="text-sm font-medium text-slate-700">
              {label('Photo (5 MB)', 'ছবি (৫ এমবি)')}
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
              className="mt-1 block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-600 file:px-3 file:py-1.5 file:text-white"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">
              {label('Video (50 MB)', 'ভিডিও (৫০ এমবি)')}
            </span>
            <input
              type="file"
              accept="video/mp4,video/webm"
              onChange={(e) => setVideo(e.target.files?.[0] ?? null)}
              className="mt-1 block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-600 file:px-3 file:py-1.5 file:text-white"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">
              {label('Attachment', 'সংযুক্তি')}
            </span>
            <input
              type="file"
              onChange={(e) => setAttachment(e.target.files?.[0] ?? null)}
              className="mt-1 block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-600 file:px-3 file:py-1.5 file:text-white"
            />
          </label>
        </div>

        <div className="flex gap-3 border-t border-slate-100 pt-5">
          <button
            type="button"
            disabled={busy || !canWrite}
            onClick={() => handleAction('draft')}
            className="rounded-lg border border-brand-600 px-5 py-2.5 font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-50"
          >
            {busy ? label('Saving…', 'সংরক্ষণ হচ্ছে…') : label('Save draft', 'ড্রাফট সংরক্ষণ')}
          </button>
          <button
            type="button"
            disabled={busy || !canWrite}
            onClick={() => handleAction('submitted')}
            className="rounded-lg bg-brand-600 px-5 py-2.5 font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {label('Submit for review', 'পর্যালোচনার জন্য জমা দিন')}
          </button>
        </div>
      </form>
    </div>
  );
}
