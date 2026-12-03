import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Spinner, EmptyState, formatDateTime } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { AuditLog } from '@/lib/types';

export function AdminAudit() {
  const { lang } = useI18n();
  const label = (en: string, bn: string) => lang === 'bn' ? bn : en;
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) setError(error.message);
      else setLogs(data ?? []);
      setLoading(false);
    })();
  }, []);

  if (loading) return <Spinner label={label('Loading audit trail…', 'অডিট লগ লোড হচ্ছে…')} />;
  if (error) return <p className="text-red-600">{error}</p>;

  return (
    <div>
      <h1 className="font-serif text-2xl font-bold text-navy-900">{label('Audit Log', 'অডিট লগ')}</h1>
      <p className="mt-1 text-sm text-slate-500">
        {label('Every important admin action (approvals, rejections, suspensions, role changes) is recorded here permanently.', 'অনুমোদন, বাতিল, স্থগিত ও রোল পরিবর্তনের মতো গুরুত্বপূর্ণ অ্যাডমিন কার্যক্রম এখানে সংরক্ষিত হয়।')}
      </p>

      {logs.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title={label('No admin actions recorded yet', 'এখনো কোনো অ্যাডমিন কার্যক্রম নেই')}
            hint={label('Approvals and rejections will appear here as they happen.', 'অনুমোদন ও বাতিলের কার্যক্রম এখানে দেখা যাবে।')}
          />
        </div>
      ) : (
        <ul className="mt-6 space-y-2">
          {logs.map((log) => (
            <li
              key={log.id}
              className="flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-lg bg-white p-4 text-sm shadow-sm"
            >
              <span className="rounded bg-navy-50 px-2 py-0.5 font-mono text-xs text-navy-800">
                {log.action}
              </span>
              <span className="font-medium text-slate-800">{log.actor_name ?? 'Unknown'}</span>
              <span className="text-slate-600">{log.details}</span>
              <span className="ml-auto text-xs text-slate-400">
                {formatDateTime(log.created_at)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
