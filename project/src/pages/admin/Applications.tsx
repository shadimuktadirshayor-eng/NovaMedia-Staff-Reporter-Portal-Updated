import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { recordAudit } from '@/lib/audit';
import { Spinner, EmptyState, Alert, formatDate } from '@/components/ui';
import { useI18n, statusLabel } from '@/lib/i18n';
import { DISTRICTS, type Profile, type AccountStatus } from '@/lib/types';

const STATUS_PILL: Record<string, string> = {
  approved: 'bg-emerald-100 text-emerald-800',
  pending: 'bg-amber-100 text-amber-800',
  temporarily_suspended: 'bg-orange-100 text-orange-800',
  suspended: 'bg-red-100 text-red-800',
  expired: 'bg-slate-200 text-slate-700',
  rejected: 'bg-red-100 text-red-700',
};

export function AdminApplications() {
  const { profile: me } = useAuth();
  const { lang } = useI18n();
  const [apps, setApps] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [modal, setModal] = useState<
    | { kind: 'reject'; target: Profile }
    | { kind: 'suspend'; target: Profile }
    | { kind: 'permanent'; target: Profile }
    | { kind: 'approve'; target: Profile }
    | null
  >(null);
  const [form, setForm] = useState({
    reason: '',
    reason_bn: '',
    end: '',
    showPublic: false,
    district: '',
    upazila: '',
    designation: '',
    validUntil: '',
  });

  const label = (en: string, bn: string) => (lang === 'bn' ? bn : en);

  async function load() {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'reporter')
      .order('created_at', { ascending: false });
    if (error) setError(error.message);
    else {
      const now = new Date();
      const today = now.toISOString().slice(0, 10);
      setApps((data ?? []).map((row) => {
        const item = row as Profile;
        if (item.status === 'temporarily_suspended' && item.suspension_end && new Date(item.suspension_end) <= now) {
          return { ...item, status: item.id_valid_until && item.id_valid_until < today ? 'expired' : 'approved' };
        }
        if (item.status === 'approved' && item.id_valid_until && item.id_valid_until < today) {
          return { ...item, status: 'expired' };
        }
        return item;
      }));
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function updateProfile(
    target: Profile,
    updates: Record<string, unknown>,
    auditAction: string
  ) {
    setBusyId(target.id);
    setError(null);
    const { error } = await supabase.rpc('admin_update_profile', {
      p_profile_id: target.id,
      p_updates: updates,
    });
    setBusyId(null);
    if (error) {
      setError(error.message);
      return false;
    }
    await recordAudit(
      auditAction,
      `${target.full_name} (${target.application_no ?? target.id})`
    );
    await load();
    return true;
  }

  async function regenerateQr(target: Profile) {
    setBusyId(target.id);
    const { data, error } = await supabase.rpc('admin_regenerate_qr', {
      p_profile: target.id,
    });
    setBusyId(null);
    if (error) setError(error.message);
    else await recordAudit('regenerate_qr', target.full_name ?? '');
    void data;
    await load();
  }

  const openModal = (
    kind: 'reject' | 'suspend' | 'permanent' | 'approve',
    target: Profile
  ) => {
    setForm({
      reason: '',
      reason_bn: '',
      end: '',
      showPublic: false,
      district: target.district ?? '',
      upazila: target.upazila ?? '',
      designation: target.designation ?? 'Reporter',
      validUntil: target.id_valid_until ?? '',
    });
    setModal({ kind, target });
  };

  async function confirmModal() {
    if (!modal) return;
    const { kind, target } = modal;
    if ((kind === 'reject' || kind === 'suspend' || kind === 'permanent') && !form.reason.trim()) {
      setError(label('Please provide a reason before continuing.', 'চালিয়ে যাওয়ার আগে কারণ লিখুন।'));
      return;
    }
    if (kind === 'suspend' && !form.end) {
      setError(label('Choose an end date for temporary suspension.', 'সাময়িক স্থগিতের শেষ তারিখ নির্বাচন করুন।'));
      return;
    }
    let success = false;
    if (kind === 'approve') {
      success = await updateProfile(
        target,
        {
          status: 'approved' as AccountStatus,
          district: form.district,
          upazila: form.upazila,
          designation: form.designation,
          id_valid_until: form.validUntil || null,
          rejection_reason: null,
          suspension_type: null,
          suspension_reason: null,
          suspension_reason_bn: null,
          suspension_start: null,
          suspension_end: null,
        },
        'approve_reporter'
      );
    } else if (kind === 'reject') {
      success = await updateProfile(
        target,
        {
          status: 'rejected' as AccountStatus,
          rejection_reason: form.reason || 'Application rejected',
        },
        'reject_reporter'
      );
    } else if (kind === 'suspend') {
      success = await updateProfile(
        target,
        {
          status: 'temporarily_suspended' as AccountStatus,
          suspension_type: 'temporary',
          suspension_reason: form.reason,
          suspension_reason_bn: form.reason_bn,
          suspension_start: new Date().toISOString(),
          suspension_end: form.end ? new Date(`${form.end}T23:59:59`).toISOString() : null,
          show_suspension_public: form.showPublic,
        },
        'temporarily_suspend_reporter'
      );
    } else {
      success = await updateProfile(
        target,
        {
          status: 'suspended' as AccountStatus,
          suspension_type: 'permanent',
          suspension_reason: form.reason,
          suspension_reason_bn: form.reason_bn,
          suspension_start: new Date().toISOString(),
          suspension_end: null,
          show_suspension_public: form.showPublic,
        },
        'permanently_suspend_reporter'
      );
    }
    if (success) setModal(null);
  }

  if (loading) return <Spinner label={label('Loading applications…', 'আবেদনসমূহ লোড হচ্ছে…')} />;

  const pending = apps.filter((a) => a.status === 'pending');
  const others = apps.filter((a) => a.status !== 'pending');

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-brand-950">
          {label('Reporter Applications', 'রিপোর্টার আবেদনসমূহ')}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {label(
            'Review applications, approve with district/designation/validity, suspend temporarily or permanently, and manage QR codes.',
            'আবেদন পর্যালোচনা করুন, জেলা/পদবি/মেয়াদসহ অনুমোদন দিন, সাময়িক বা স্থায়ীভাবে স্থগিত করুন এবং কিউআর কোড পরিচালনা করুন।'
          )}
        </p>
      </div>

      {error && <Alert kind="error">{error}</Alert>}

      <section>
        <h2 className="mb-3 font-semibold text-slate-900">
          {label('Pending review', 'অপেক্ষমাণ')} ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <EmptyState title={label('No pending applications', 'কোনো আবেদন অপেক্ষমাণ নেই')} />
        ) : (
          <ul className="space-y-3">
            {pending.map((a) => (
              <li key={a.id} className="rounded-xl bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-start gap-4">
                  {a.photo_url ? (
                    <img src={a.photo_url} alt="" className="h-16 w-16 rounded-lg object-cover" />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-brand-50 text-xl font-bold text-brand-400">
                      {a.full_name.charAt(0)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900">{a.full_name}</p>
                    <p className="text-xs text-slate-500">
                      <span className="font-mono">{a.application_no}</span> ·{' '}
                      {formatDate(a.created_at)}
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      {a.phone} · {a.district}
                      {a.upazila ? ` · ${a.upazila}` : ''}
                    </p>
                    {a.experience && (
                      <p className="mt-1 text-sm text-slate-500 line-clamp-2">
                        {a.experience}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      disabled={busyId === a.id || me?.role !== 'admin'}
                      onClick={() => openModal('approve', a)}
                      className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                    >
                      {label('Approve', 'অনুমোদন')}
                    </button>
                    <button
                      disabled={busyId === a.id || me?.role !== 'admin'}
                      onClick={() => openModal('reject', a)}
                      className="rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      {label('Reject', 'বাতিল')}
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-semibold text-slate-900">
          {label('All reporters', 'সকল রিপোর্টার')} ({others.length})
        </h2>
        <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">{label('Reporter', 'রিপোর্টার')}</th>
                <th className="px-4 py-3">{label('Reporter ID', 'আইডি')}</th>
                <th className="px-4 py-3">{label('Area', 'এলাকা')}</th>
                <th className="px-4 py-3">{label('Status', 'অবস্থা')}</th>
                <th className="px-4 py-3">{label('Valid until', 'মেয়াদ')}</th>
                <th className="px-4 py-3">{label('Actions', 'অ্যাকশন')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {others.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{a.full_name}</p>
                    <p className="text-xs text-slate-400">{a.designation}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{a.reporter_id ?? '—'}</td>
                  <td className="px-4 py-3 text-xs">
                    {a.district || '—'}
                    {a.upazila ? ` · ${a.upazila}` : ''}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        STATUS_PILL[a.status]
                      }`}
                    >
                      {statusLabel(a.status, lang === 'bn' ? 'bn' : 'en')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {a.id_valid_until ? formatDate(a.id_valid_until) : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {a.status === 'approved' && (
                        <>
                          <button
                            disabled={me?.role !== 'admin'}
                            onClick={() => openModal('suspend', a)}
                            className="rounded border border-orange-300 px-2 py-1 text-xs font-medium text-orange-700 hover:bg-orange-50 disabled:opacity-50"
                          >
                            {label('Suspend', 'স্থগিত')}
                          </button>
                          <button
                            disabled={me?.role !== 'admin' || busyId === a.id}
                            onClick={() => openModal('permanent', a)}
                            className="rounded border border-red-300 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                          >
                            {label('Suspend permanently', 'স্থায়ী স্থগিত')}
                          </button>
                        </>
                      )}
                      {(a.status === 'suspended' ||
                        a.status === 'temporarily_suspended' ||
                        a.status === 'expired' ||
                        a.status === 'rejected') && (
                        <button
                          disabled={me?.role !== 'admin'}
                          onClick={() => openModal('approve', a)}
                          className="rounded border border-emerald-300 px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
                        >
                          {label('Reactivate', 'পুনরায় চালু')}
                        </button>
                      )}
                      <button
                        disabled={me?.role !== 'admin' || busyId === a.id}
                        onClick={() => regenerateQr(a)}
                        className="rounded border border-brand-300 px-2 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50 disabled:opacity-50"
                      >
                        {label('New QR', 'নতুন কিউআর')}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              {modal.kind === 'approve'
                ? label(`Approve ${modal.target.full_name}`, `${modal.target.full_name} অনুমোদন`)
                : modal.kind === 'reject'
                  ? label(`Reject ${modal.target.full_name}`, `${modal.target.full_name} বাতিল`)
                  : modal.kind === 'permanent'
                    ? label(`Permanently suspend ${modal.target.full_name}`, `${modal.target.full_name} স্থায়ীভাবে স্থগিত`)
                    : label(`Suspend ${modal.target.full_name}`, `${modal.target.full_name} সাময়িক স্থগিত`)}
            </h3>

            {modal.kind === 'approve' && (
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-sm">
                    {label('District', 'জেলা')}
                    <select
                      value={form.district}
                      onChange={(e) => setForm((f) => ({ ...f, district: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    >
                      {DISTRICTS.map((d) => (
                        <option key={d}>{d}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm">
                    {label('Upazila', 'উপজেলা')}
                    <input
                      value={form.upazila}
                      onChange={(e) => setForm((f) => ({ ...f, upazila: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </label>
                </div>
                <label className="block text-sm">
                  {label('Designation', 'পদবি')}
                  <input
                    value={form.designation}
                    onChange={(e) => setForm((f) => ({ ...f, designation: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-sm">
                  {label('ID valid until (optional)', 'আইডি মেয়াদ (ঐচ্ছিক)')}
                  <input
                    type="date"
                    value={form.validUntil}
                    onChange={(e) => setForm((f) => ({ ...f, validUntil: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
              </div>
            )}

            {modal.kind === 'reject' && (
              <textarea
                rows={3}
                value={form.reason}
                onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                placeholder={label('Reason shown to the applicant…', 'আবেদনকারী দেখবে এমন কারণ…')}
                className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            )}

            {(modal.kind === 'suspend' || modal.kind === 'permanent') && (
              <div className="mt-4 space-y-3">
                <label className="block text-sm">
                  {label('Reason (English)', 'কারণ (ইংরেজি)')}
                  <textarea
                    rows={2}
                    value={form.reason}
                    onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-sm">
                  {label('কারণ (বাংলা)', 'কারণ (বাংলা)')}
                  <textarea
                    rows={2}
                    value={form.reason_bn}
                    onChange={(e) => setForm((f) => ({ ...f, reason_bn: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
                {modal.kind === 'suspend' && <label className="block text-sm">
                  {label('Expected end date', 'প্রত্যাশিত শেষ তারিখ')}
                  <input
                    type="date"
                    value={form.end}
                    onChange={(e) => setForm((f) => ({ ...f, end: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>}
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.showPublic}
                    onChange={(e) => setForm((f) => ({ ...f, showPublic: e.target.checked }))}
                  />
                  {label(
                    'Show suspension reason publicly on the verification page',
                    'যাচাই পৃষ্ঠায় স্থগিতের কারণ প্রকাশ্যে দেখান'
                  )}
                </label>
              </div>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setModal(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium"
              >
                {label('Cancel', 'বাতিল')}
              </button>
              <button
                onClick={confirmModal}
                className={`rounded-lg px-5 py-2 text-sm font-semibold text-white ${
                  modal.kind === 'reject' ? 'bg-red-600 hover:bg-red-500' : 'bg-brand-600 hover:bg-brand-700'
                }`}
              >
                {modal.kind === 'approve'
                  ? label('Approve', 'অনুমোদন')
                  : modal.kind === 'reject'
                    ? label('Reject', 'বাতিল')
                    : modal.kind === 'permanent'
                      ? label('Suspend permanently', 'স্থায়ীভাবে স্থগিত')
                      : label('Suspend', 'স্থগিত')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
