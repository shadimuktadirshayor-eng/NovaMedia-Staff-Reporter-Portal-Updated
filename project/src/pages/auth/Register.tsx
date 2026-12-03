import { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { uploadMedia, MAX_PHOTO_BYTES } from '@/lib/storage';
import { Alert, Spinner } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { DISTRICTS } from '@/lib/types';

export function RegisterPage() {
  const { t, lang } = useI18n();
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    phone: '',
    address: '',
    district: DISTRICTS[0],
    upazila: '',
    designation: 'Staff Reporter',
    experience: '',
  });
  const [photo, setPhoto] = useState<File | null>(null);
  const [requestedRole, setRequestedRole] = useState<'reporter' | 'editor' | 'admin'>('reporter');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ applicationNo: string | null; photoDeferred: boolean; staffAccount: boolean } | null>(null);

  const set =
    (k: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (photo && photo.size > MAX_PHOTO_BYTES) {
      setError(
        lang === 'bn' ? 'ছবি ৫ এমবি-এর কম হতে হবে।' : 'Photograph must be smaller than 5 MB.'
      );
      return;
    }
    setLoading(true);
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          data: {
            full_name: form.full_name.trim(),
            phone: form.phone.trim(),
            address: form.address.trim(),
            district: form.district,
            upazila: form.upazila.trim(),
            designation: form.designation.trim(),
            experience: form.experience.trim(),
            requested_role: requestedRole,
          },
        },
      });
      if (signUpError) throw signUpError;
      const user = data.user;
      if (!user) throw new Error('Registration succeeded but no user was returned.');

      let photoDeferred = Boolean(photo && !data.session);
      if (photo && data.session) {
        try {
          const photoPath = await uploadMedia('reporter-photos', user.id, photo);
          const { error: photoError } = await supabase
            .from('profiles')
            .update({ photo_url: photoPath })
            .eq('id', user.id);
          if (photoError) throw photoError;
        } catch (photoUploadError) {
          photoDeferred = true;
          console.error('Reporter photo upload deferred:', photoUploadError);
        }
      }

      const { data: statusRows, error: statusError } = await supabase.rpc(
        'lookup_application_status',
        { lookup_email: form.email.trim().toLowerCase() }
      );
      if (statusError) throw statusError;
      const applicationNo = statusRows?.[0]?.application_no ?? null;

      if (data.session) await supabase.auth.signOut();
      setDone({ applicationNo, photoDeferred, staffAccount: requestedRole !== 'reporter' && !applicationNo });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === 'bn'
            ? 'আবেদন ব্যর্থ হয়েছে।'
            : 'Registration failed.'
      );
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="mx-auto max-w-lg py-10">
        <div className="rounded-xl border border-brand-200 bg-brand-50 p-8 text-center">
          <h1 className="text-2xl font-bold text-brand-900">
            {t('Application received')}
          </h1>
          {done.applicationNo && <p className="mt-3 text-brand-900">
            {lang === 'bn' ? 'আপনার আবেদন নম্বর' : 'Your application number is'}{' '}
            <span className="font-mono font-bold">{done.applicationNo}</span>
          </p>}
          <p className="mt-2 text-sm text-brand-700">
            {done.staffAccount
              ? (lang === 'bn' ? 'আপনার স্টাফ আমন্ত্রণ গ্রহণ করা হয়েছে। এখন লগইন করতে পারবেন।' : 'Your staff invitation was accepted. You can now sign in.')
              : (lang === 'bn' ? 'অনুমোদনের পর আপনি স্থায়ী রিপোর্টার আইডি ও প্রেস কার্ড পাবেন।' : 'Once approved you will receive a permanent Reporter ID and press card.')}
          </p>
          {done.photoDeferred && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">{lang === 'bn' ? 'ইমেইল নিশ্চিত করার পর লগইন করে প্রোফাইল থেকে ছবি আপলোড করুন।' : 'After confirming your email, sign in and upload your photograph from your profile.'}</p>}
          <Link
            to="/login"
            className="mt-6 inline-block rounded-lg bg-brand-600 px-5 py-2.5 font-medium text-white hover:bg-brand-700"
          >
            {t('Reporter Login')}
          </Link>
        </div>
      </div>
    );
  }

  const label = (en: string, bn: string) => (lang === 'bn' ? bn : en);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-bold text-brand-950">
        {t('Reporter Application')}
      </h1>
      <p className="mt-2 text-slate-600">
        {lang === 'bn'
          ? 'অনুমোদিত রিপোর্টার হওয়ার জন্য আবেদন করুন। আবেদন সাথে সাথেই একটি আবেদন নম্বর পাবেন।'
          : 'Fill in your details to apply for an accredited reporter position. You will receive an application number immediately.'}
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5 rounded-xl bg-white p-6 shadow-sm">
        {error && <Alert kind="error">{error}</Alert>}

        <label className="block rounded-xl border border-violet-100 bg-violet-50/60 p-4">
          <span className="text-sm font-semibold text-slate-800">{label('Account type', 'অ্যাকাউন্টের ধরন')}</span>
          <select value={requestedRole} onChange={(e) => setRequestedRole(e.target.value as 'reporter' | 'editor' | 'admin')} className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm">
            <option value="reporter">{label('Reporter application', 'রিপোর্টার আবেদন')}</option>
            <option value="editor">{label('Editor (invitation required)', 'এডিটর (আমন্ত্রণ প্রয়োজন)')}</option>
            <option value="admin">{label('Administrator (invitation required)', 'অ্যাডমিন (আমন্ত্রণ প্রয়োজন)')}</option>
          </select>
          {requestedRole !== 'reporter' && <p className="mt-2 text-xs leading-5 text-violet-800">{label('Staff access is granted only when an administrator has created an invitation for this exact email and role. Without a matching invitation, the account remains a reporter application.', 'এই ইমেইল ও রোলের জন্য অ্যাডমিনের আমন্ত্রণ থাকলেই স্টাফ অ্যাক্সেস দেওয়া হবে। আমন্ত্রণ না থাকলে অ্যাকাউন্টটি সাধারণ রিপোর্টার আবেদন হিসেবেই থাকবে।')}</p>}
        </label>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-medium text-slate-700">{t('Full name')} *</span>
            <input
              required
              value={form.full_name}
              onChange={set('full_name')}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-brand-600 focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">{t('Email')} *</span>
            <input
              required
              type="email"
              value={form.email}
              onChange={set('email')}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-brand-600 focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">{t('Password')} *</span>
            <input
              required
              type="password"
              minLength={8}
              value={form.password}
              onChange={set('password')}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-brand-600 focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">{t('Phone')} *</span>
            <input
              required
              value={form.phone}
              onChange={set('phone')}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-brand-600 focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">{t('District')}</span>
            <select
              value={form.district}
              onChange={set('district')}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-brand-600 focus:outline-none"
            >
              {DISTRICTS.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">{t('Upazila')}</span>
            <input
              value={form.upazila}
              onChange={set('upazila')}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-brand-600 focus:outline-none"
            />
          </label>
        </div>

        <label className="block">
          <span className="text-sm font-medium text-slate-700">{t('Address')}</span>
          <input
            value={form.address}
            onChange={set('address')}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-brand-600 focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            {label('Requested designation', 'পদবির আবেদন')}
          </span>
          <input
            value={form.designation}
            onChange={set('designation')}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-brand-600 focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            {label('Previous experience', 'পূর্বের অভিজ্ঞতা')}
          </span>
          <textarea
            rows={3}
            value={form.experience}
            onChange={set('experience')}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-brand-600 focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            {t('Photograph')} ({label('JPG/PNG, max 5 MB', 'JPG/PNG, সর্বোচ্চ ৫ এমবি')})
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
            className="mt-1 block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-600 file:px-4 file:py-2 file:text-white hover:file:bg-brand-700"
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-brand-600 py-3 font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
        >
          {loading ? t('Saving…') : t('Submit application')}
        </button>

        <p className="text-center text-sm text-slate-500">
          {label('Already applied?', 'আগে আবেদন করেছেন?')}{' '}
          <Link to="/login" className="font-medium text-brand-700 hover:underline">
            {t('Sign in')}
          </Link>
        </p>
      </form>
    </div>
  );
}
