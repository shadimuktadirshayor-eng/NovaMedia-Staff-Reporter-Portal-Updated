import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { uploadMedia, MAX_PHOTO_BYTES } from '@/lib/storage';
import { Alert, Spinner, StatusBadge, formatDate } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export function ReporterProfile() {
  const { lang } = useI18n();
  const label = (en: string, bn: string) => lang === 'bn' ? bn : en;
  const { profile, refreshProfile } = useAuth();
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    address: '',
    district: '',
    designation: '',
  });
  const [userId, setUserId] = useState<string | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setUserId(profile.id);
      setForm({
        full_name: profile.full_name ?? '',
        phone: profile.phone ?? '',
        address: profile.address ?? '',
        district: profile.district ?? '',
        designation: profile.designation ?? '',
      });
    }
  }, [profile]);

  if (!profile) return null;
  const editable = profile.status === 'approved';

  const set =
    (k: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    setError(null);
    setSaved(false);
    setLoading(true);
    try {
      const updates: Record<string, string> = { ...form };
      if (photo && userId) {
        if (photo.size > MAX_PHOTO_BYTES) {
          throw new Error('Photograph must be smaller than 5 MB.');
        }
        updates.photo_url = await uploadMedia(
          'reporter-photos',
          userId,
          photo
        );
      }
      const { error: updateError } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId);
      if (updateError) throw updateError;
      await refreshProfile();
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save changes.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h1 className="font-serif text-2xl font-bold text-navy-900">
            {label('My Profile', 'আমার প্রোফাইল')}
          </h1>
          <StatusBadge status={profile.status} />
        </div>

        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">{label('Application no.', 'আবেদন নম্বর')}</dt>
            <dd className="font-mono font-medium">
              {profile.application_no ?? '—'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">{label('Reporter ID', 'রিপোর্টার আইডি')}</dt>
            <dd className="font-mono font-medium">
              {profile.reporter_id ?? label('Assigned after approval', 'অনুমোদনের পর দেওয়া হবে')}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">{label('Organization', 'প্রতিষ্ঠান')}</dt>
            <dd className="font-medium">{profile.organization}</dd>
          </div>
          <div>
            <dt className="text-slate-500">{label('Accredited since', 'অনুমোদনের তারিখ')}</dt>
            <dd className="font-medium">{formatDate(profile.approved_at)}</dd>
          </div>
        </dl>
      </div>

      <form onSubmit={handleSave} className="space-y-5 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-slate-900">{label('Editable details', 'সম্পাদনাযোগ্য তথ্য')}</h2>
        {!editable && (
          <Alert kind="info">
            {label('Saving is disabled until your account is approved — the fields below are read-only for now.', 'আপনার অ্যাকাউন্ট অনুমোদিত না হওয়া পর্যন্ত সংরক্ষণ বন্ধ থাকবে এবং নিচের তথ্য শুধু দেখা যাবে।')}
          </Alert>
        )}
        {error && <Alert kind="error">{error}</Alert>}
        {saved && <Alert kind="success">{label('Profile saved.', 'প্রোফাইল সংরক্ষিত হয়েছে।')}</Alert>}

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-medium text-slate-700">{label('Full name', 'পূর্ণ নাম')}</span>
            <input
              required
              disabled={!editable}
              value={form.full_name}
              onChange={set('full_name')}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 disabled:bg-slate-100 disabled:text-slate-500"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">{label('Phone', 'মোবাইল')}</span>
            <input
              disabled={!editable}
              value={form.phone}
              onChange={set('phone')}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 disabled:bg-slate-100 disabled:text-slate-500"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">{label('District', 'জেলা')}</span>
            <input
              disabled={!editable}
              value={form.district}
              onChange={set('district')}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 disabled:bg-slate-100 disabled:text-slate-500"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">{label('Designation', 'পদবি')}</span>
            <input
              disabled={!editable}
              value={form.designation}
              onChange={set('designation')}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 disabled:bg-slate-100 disabled:text-slate-500"
            />
          </label>
        </div>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">{label('Address', 'ঠিকানা')}</span>
          <input
            disabled={!editable}
            value={form.address}
            onChange={set('address')}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 disabled:bg-slate-100 disabled:text-slate-500"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            {label('New photograph (JPG/PNG, max 5 MB)', 'নতুন ছবি (JPG/PNG, সর্বোচ্চ ৫ এমবি)')}
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={!editable}
            onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
            className="mt-1 block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-navy-800 file:px-4 file:py-2 file:text-white"
          />
        </label>

        <button
          type="submit"
          disabled={loading || !editable}
          className="rounded-lg bg-brand-600 px-6 py-2.5 font-semibold text-white hover:bg-brand-500 disabled:opacity-50"
        >
          {loading ? label('Saving…', 'সংরক্ষণ হচ্ছে…') : label('Save changes', 'পরিবর্তন সংরক্ষণ')}
        </button>
      </form>
    </div>
  );
}
