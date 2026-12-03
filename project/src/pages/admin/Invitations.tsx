import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { Spinner, EmptyState, Alert, formatDate } from '@/components/ui';
import type { StaffInvitation } from '@/lib/types';
import { useI18n } from '@/lib/i18n';

export function AdminInvitations() {
  const { isAdmin } = useAuth();
  const { lang } = useI18n();
  const label = (en: string, bn: string) => lang === 'bn' ? bn : en;
  const [invites, setInvites] = useState<StaffInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'admin' | 'editor'>('editor');

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from('staff_invitations')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) setError(error.message);
    else setInvites(data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const { error } = await supabase
      .from('staff_invitations')
      .insert({ email: email.trim().toLowerCase(), role });
    if (error) setError(error.message);
    else setEmail('');
    await load();
  }

  async function remove(id: string) {
    setError(null);
    const { error } = await supabase.from('staff_invitations').delete().eq('id', id);
    if (error) setError(error.message);
    await load();
  }

  if (loading) return <Spinner label={label('Loading invitations…', 'আমন্ত্রণ লোড হচ্ছে…')} />;

  return (
    <div className="max-w-2xl">
      <h1 className="font-serif text-2xl font-bold text-navy-900">
        {label('Staff Invitations', 'স্টাফ আমন্ত্রণ')}
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        {label('Invite a new editor or administrator. They must register with this exact email address and select the invited role. Public signups without a matching invite remain reporters.', 'নতুন এডিটর বা অ্যাডমিনকে আমন্ত্রণ জানান। তাকে একই ইমেইল ও আমন্ত্রিত রোল নির্বাচন করে নিবন্ধন করতে হবে। সঠিক আমন্ত্রণ ছাড়া অ্যাকাউন্ট রিপোর্টার হিসেবেই থাকবে।')}
      </p>

      {error && (
        <div className="mt-4">
          <Alert kind="error">{error}</Alert>
        </div>
      )}

      {isAdmin && (
        <form onSubmit={invite} className="mt-6 flex flex-wrap gap-3 rounded-xl bg-white p-4 shadow-sm">
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="colleague@novamedia.news"
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as 'admin' | 'editor')}
            className="rounded-lg border border-slate-300 px-3 py-2"
          >
            <option value="editor">Editor</option>
            <option value="admin">Admin</option>
          </select>
          <button
            type="submit"
            className="rounded-lg bg-navy-800 px-5 py-2 font-semibold text-white hover:bg-navy-700"
          >
            {label('Invite', 'আমন্ত্রণ')}
          </button>
        </form>
      )}

      {invites.length === 0 ? (
        <div className="mt-6">
          <EmptyState title={label('No invitations yet', 'এখনো কোনো আমন্ত্রণ নেই')} />
        </div>
      ) : (
        <ul className="mt-6 space-y-2">
          {invites.map((inv) => (
            <li
              key={inv.id}
              className="flex items-center justify-between rounded-lg bg-white p-4 text-sm shadow-sm"
            >
              <div>
                <p className="font-medium text-slate-900">{inv.email}</p>
                <p className="text-xs text-slate-400">
                  {inv.role} · {label('created', 'তৈরি')} {formatDate(inv.created_at)}
                  {inv.used_at ? ` · ${label('used', 'ব্যবহৃত')} ${formatDate(inv.used_at)}` : ` · ${label('unused', 'অব্যবহৃত')}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded px-2 py-0.5 text-xs font-medium ${
                    inv.used_at
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {inv.used_at ? label('Used', 'ব্যবহৃত') : label('Pending', 'অপেক্ষমাণ')}
                </span>
                {isAdmin && !inv.used_at && (
                  <button
                    onClick={() => remove(inv.id)}
                    className="rounded border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                  >
                    {label('Revoke', 'বাতিল')}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
