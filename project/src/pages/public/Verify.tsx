import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ShieldCheck, ShieldAlert, ShieldQuestion } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useI18n, statusLabel } from '@/lib/i18n';
import { Spinner, formatDate } from '@/components/ui';
import type { VerifyResult } from '@/lib/types';

export function VerifyPage() {
  const { code } = useParams<{ code: string }>();
  const { t, lang } = useI18n();
  const [input, setInput] = useState(code ?? '');
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [checked, setChecked] = useState(false);
  const [loading, setLoading] = useState(false);

  async function lookup(id: string) {
    if (!id.trim()) return;
    setLoading(true);
    setResult(null);
    setChecked(false);
    const { data, error } = await supabase.rpc('verify_reporter', {
      reporter_code: id.trim(),
    });
    setResult(error ? null : (data?.[0] ?? null));
    setChecked(true);
    setLoading(false);
  }

  useEffect(() => {
    setInput(code ?? '');
    if (code) lookup(code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  const valid = result?.status === 'approved';

  return (
    <div className="mx-auto max-w-xl py-6" dir="ltr">
      <div className="text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-brand-600" />
        <h1 className="mt-3 text-3xl font-bold text-brand-950">
          {t('Verify a Press ID')}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {lang === 'bn'
            ? 'প্রেস কার্ডে মুদ্রিত রিপোর্টার আইডি বা কিউআর কোড স্ক্যান করে সর্বশেষ অবস্থা দেখুন। স্থগিত বা মেয়াদোত্তীর্ণ কার্ড সাথে সাথে অবৈধ দেখায়।'
            : 'Enter the Reporter ID printed on a press card (or scan its QR) to see the live accreditation status. Suspended and expired cards show as invalid immediately.'}
        </p>
      </div>

      <form
        className="mt-8 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          lookup(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t('e.g. RPT-2026-0007')}
          className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 font-mono focus:border-brand-600 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-brand-600 px-5 py-2.5 font-medium text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {t('Verify')}
        </button>
      </form>

      {loading && <Spinner label={t('Checking credential…')} />}

      {!loading && checked && !result && (
        <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-red-600" />
          <h2 className="mt-3 text-lg font-bold text-red-900">
            {t('Credential not found')}
          </h2>
        </div>
      )}

      {!loading && result && (
        <div
          className={`mt-8 overflow-hidden rounded-xl border shadow-sm ${
            valid ? 'border-emerald-300' : 'border-red-300'
          }`}
        >
          <div
            className={`flex items-center gap-3 px-6 py-4 ${
              valid ? 'bg-emerald-600' : 'bg-red-600'
            } text-white`}
          >
            {valid ? (
              <ShieldCheck className="h-8 w-8" />
            ) : (
              <ShieldQuestion className="h-8 w-8" />
            )}
            <div>
              <p className="text-lg font-bold">
                {valid
                  ? t('Verified — credential is valid')
                  : result.status === 'suspended' || result.status === 'temporarily_suspended'
                    ? t('Invalid — credential is suspended')
                    : t('Invalid — credential is not active')}
              </p>
              <p className="text-sm opacity-90">
                {statusLabel(result.status, lang)}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center gap-6 bg-white p-6 sm:flex-row">
            {result.photo_url ? (
              <img
                src={result.photo_url}
                alt={result.full_name}
                className="h-32 w-32 rounded-lg border-2 border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-32 w-32 items-center justify-center rounded-lg bg-slate-100 text-3xl font-bold text-slate-400">
                {result.full_name.charAt(0)}
              </div>
            )}
            <dl className="flex-1 space-y-1 text-sm">
              {[
                [t('Name'), result.full_name],
                [t('Reporter ID'), result.reporter_id],
                [t('Designation'), result.designation],
                [t('Organization'), result.organization],
                [t('District'), result.district || '—'],
                [t('Upazila'), result.upazila || '—'],
                [
                  t('Valid until'),
                  result.id_valid_until ? formatDate(result.id_valid_until) : lang === 'bn' ? 'অবধারিত নয়' : 'No expiry',
                ],
                [t('Accredited'), formatDate(result.approved_at)],
              ].map(([k, v]) => (
                <div key={k as string} className="flex gap-2">
                  <dt className="w-28 shrink-0 font-medium text-slate-500">{k}</dt>
                  <dd className="font-semibold text-slate-900">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {result.suspension_reason_public && (
            <div className="border-t border-red-100 bg-red-50 px-6 py-4 text-sm text-red-900">
              <strong>
                {lang === 'bn' ? 'স্থগিতের বিবরণ' : 'Suspension details'}:
              </strong>{' '}
              {lang === 'bn' &&
              (result.suspension_reason_public_bn ||
                result.suspension_reason_public)
                ? (result.suspension_reason_public_bn ||
                    result.suspension_reason_public)
                : result.suspension_reason_public}
            </div>
          )}

          <div className="border-t border-brand-100 bg-brand-50 px-6 py-3 text-center text-xs text-brand-700">
            {lang === 'bn'
              ? 'এই অবস্থাটি সরাসরি ডেটাবেস থেকে সর্বশেষ তথ্য অনুযায়ী দেখানো হচ্ছে।'
              : 'This status was retrieved live from the official database just now.'}
          </div>
        </div>
      )}

      <p className="mt-8 text-center text-sm text-slate-500">
        <Link to="/register" className="font-medium text-brand-700 hover:underline">
          {t('Apply now')}
        </Link>
      </p>
    </div>
  );
}
