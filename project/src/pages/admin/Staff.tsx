import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { recordAudit } from '@/lib/audit';
import { useI18n } from '@/lib/i18n';
import { Spinner, EmptyState, StatusBadge, Alert } from '@/components/ui';
import type { Profile, UserRole } from '@/lib/types';

export function AdminStaff() {
  const { profile: me } = useAuth();
  const { lang } = useI18n();
  const label = (en: string, bn: string) => lang === 'bn' ? bn : en;
  const [people, setPeople] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) setError(error.message);
    else setPeople(data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function changeRole(p: Profile, role: UserRole) {
    setError(null);
    const { error } = await supabase.rpc('admin_update_profile', {
      p_profile_id: p.id,
      p_updates: { role },
    });
    if (error) setError(error.message);
    else await recordAudit('change_role', `${p.full_name} → ${role}`);
    await load();
  }



  if (loading) return <Spinner label={label('Loading directory…', 'ডিরেক্টরি লোড হচ্ছে…')} />;

  return (
    <div>
      <h1 className="font-serif text-2xl font-bold text-navy-900">
        {label('Staff & Reporters', 'স্টাফ ও রিপোর্টার')}
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        {label('Full directory of every account. Admins can adjust roles and statuses.', 'সকল অ্যাকাউন্টের তালিকা। অ্যাডমিন রোল ও অ্যাকাউন্ট পরিচালনা করতে পারবেন।')}
      </p>

      {error && (
        <div className="mt-4">
          <Alert kind="error">{error}</Alert>
        </div>
      )}

      {people.length === 0 ? (
        <div className="mt-6">
          <EmptyState title={label('No accounts yet', 'এখনো কোনো অ্যাকাউন্ট নেই')} />
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl bg-white shadow-sm">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">{label('Name', 'নাম')}</th>
                <th className="px-4 py-3">{label('Role', 'রোল')}</th>
                <th className="px-4 py-3">{label('Status', 'অবস্থা')}</th>
                <th className="px-4 py-3">{label('Reporter ID', 'রিপোর্টার আইডি')}</th>
                {me?.role === 'admin' && <th className="px-4 py-3">{label('Actions', 'অ্যাকশন')}</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {people.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{p.full_name || p.id}</p>
                    <p className="text-xs text-slate-400">{p.designation}</p>
                  </td>
                  <td className="px-4 py-3 capitalize">{p.role}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{p.reporter_id ?? '—'}</td>
                  {me?.role === 'admin' && (
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <select
                          value={p.role}
                          onChange={(e) => changeRole(p, e.target.value as UserRole)}
                          className="rounded border border-slate-300 px-2 py-1 text-xs"
                        >
                          <option value="reporter">reporter</option>
                          <option value="editor">editor</option>
                          <option value="admin">admin</option>
                        </select>
                        <Link
                          to="/admin/applications"
                          className="rounded border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-800"
                        >
                          {label('Manage status', 'স্ট্যাটাস পরিচালনা')}
                        </Link>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
