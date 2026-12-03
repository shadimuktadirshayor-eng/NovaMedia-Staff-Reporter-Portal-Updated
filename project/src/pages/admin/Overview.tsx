import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, UsersRound, Clock3, BadgeCheck, ShieldAlert, ClipboardList, UserRound, Activity, FileText } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { Alert, EmptyState, Spinner, StatusBadge, formatDate } from '@/components/ui';
import type { Profile } from '@/lib/types';

export function AdminOverview() {
  const { profile: me } = useAuth();
  const { lang } = useI18n();
  const [people, setPeople] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const bn = lang === 'bn';
  const label = (en: string, bangla: string) => bn ? bangla : en;

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
      if (!alive) return;
      if (error) setError(error.message);
      else setPeople((data ?? []) as Profile[]);
      setLoading(false);
    })();
    return () => { alive = false; };
  }, []);

  if (loading) return <Spinner label={label('Loading operations overview…', 'ওভারভিউ লোড হচ্ছে…')} />;
  const reporters = people.filter((p) => p.role === 'reporter');
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const effectiveReporters = reporters.map((p) => {
    if (p.status === 'temporarily_suspended' && p.suspension_end && new Date(p.suspension_end) <= now) {
      return { ...p, status: p.id_valid_until && p.id_valid_until < today ? 'expired' as const : 'approved' as const };
    }
    if (p.status === 'approved' && p.id_valid_until && p.id_valid_until < today) return { ...p, status: 'expired' as const };
    return p;
  });
  const pending = effectiveReporters.filter((p) => p.status === 'pending');
  const active = effectiveReporters.filter((p) => p.status === 'approved');
  const restricted = effectiveReporters.filter((p) => ['suspended', 'temporarily_suspended', 'expired', 'rejected'].includes(p.status));
  const recent = [...effectiveReporters].slice(0, 6);
  const cards = [
    { title: label('Total reporters', 'মোট রিপোর্টার'), value: reporters.length, note: label('All registered reporter accounts', 'সকল নিবন্ধিত রিপোর্টার'), icon: UsersRound, tone: 'violet' },
    { title: label('Pending applications', 'অপেক্ষমাণ আবেদন'), value: pending.length, note: label('Require administrative review', 'প্রশাসনিক যাচাই প্রয়োজন'), icon: Clock3, tone: 'amber' },
    { title: label('Active credentials', 'সক্রিয় আইডি'), value: active.length, note: label('Approved and within validity', 'অনুমোদিত ও মেয়াদের মধ্যে'), icon: BadgeCheck, tone: 'emerald' },
    { title: label('Restricted accounts', 'সীমাবদ্ধ অ্যাকাউন্ট'), value: restricted.length, note: label('Suspended, expired or rejected', 'স্থগিত, মেয়াদোত্তীর্ণ বা বাতিল'), icon: ShieldAlert, tone: 'rose' },
  ];

  return <div className="space-y-7">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[11px] font-bold uppercase tracking-[.18em] text-violet-700">{label('OPERATIONS CENTER', 'অপারেশনস সেন্টার')}</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">{label(`Welcome back, ${me?.full_name?.split(' ')[0] || 'Admin'}`, `স্বাগতম, ${me?.full_name?.split(' ')[0] || 'অ্যাডমিন'}`)}</h1><p className="mt-2 text-sm text-slate-500">{label('A live overview of reporter applications and credential status.', 'রিপোর্টার আবেদন ও পরিচয়পত্রের বর্তমান অবস্থা এক নজরে।')}</p></div><Link to="/admin/applications" className="inline-flex items-center gap-2 rounded-xl bg-violet-700 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-violet-900/10 hover:bg-violet-800">{label('Review applications', 'আবেদন যাচাই করুন')}<ArrowUpRight className="h-4 w-4" /></Link></div>
    {error && <Alert kind="error">{error}</Alert>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(({ title, value, note, icon: Icon, tone }) => <div key={title} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_rgba(25,28,54,.035)]"><div className="flex items-start justify-between"><div><p className="text-xs font-semibold text-slate-500">{title}</p><p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">{value}</p></div><div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone === 'violet' ? 'bg-violet-50 text-violet-700' : tone === 'amber' ? 'bg-amber-50 text-amber-700' : tone === 'emerald' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}><Icon className="h-5 w-5" /></div></div><p className="mt-3 text-[11px] text-slate-400">{note}</p></div>)}</div>
    <div className="grid gap-5 xl:grid-cols-[1.35fr_.65fr]">
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_28px_rgba(25,28,54,.035)]"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="font-bold text-slate-900">{label('Recent reporter applications', 'সাম্প্রতিক রিপোর্টার আবেদন')}</h2><p className="mt-1 text-xs text-slate-400">{label('Latest registrations received by the portal', 'পোর্টালে সর্বশেষ নিবন্ধন')}</p></div><Link to="/admin/applications" className="text-xs font-bold text-violet-700 hover:text-violet-900">{label('View all', 'সব দেখুন')} →</Link></div>
        {recent.length ? <div className="divide-y divide-slate-100">{recent.map((p) => <div key={p.id} className="flex items-center gap-3 px-5 py-3.5"><div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-violet-50 text-xs font-bold text-violet-700">{p.photo_url ? <img src={p.photo_url} alt="" className="h-full w-full object-cover" /> : (p.full_name || 'R').charAt(0)}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-800">{p.full_name || label('Unnamed applicant', 'নামহীন আবেদনকারী')}</p><p className="mt-0.5 text-[11px] text-slate-400">{p.application_no || '—'} · {formatDate(p.created_at)}</p></div><StatusBadge status={p.status} /></div>)}</div> : <div className="p-5"><EmptyState title={label('No reporter records yet', 'এখনো কোনো রিপোর্টার রেকর্ড নেই')} /></div>}
      </section>
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_rgba(25,28,54,.035)]"><div className="flex items-center gap-2"><Activity className="h-4 w-4 text-violet-700" /><h2 className="font-bold text-slate-900">{label('Quick actions', 'দ্রুত কার্যক্রম')}</h2></div><div className="mt-4 space-y-2"><Link to="/admin/applications" className="flex items-center gap-3 rounded-xl bg-violet-50 p-3 transition hover:bg-violet-100"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-violet-700"><ClipboardList className="h-4 w-4" /></span><span className="min-w-0 flex-1"><span className="block text-xs font-bold text-slate-800">{label('Review applications', 'আবেদন যাচাই')}</span><span className="mt-0.5 block text-[10px] text-slate-500">{pending.length} {label('awaiting review', 'টি যাচাইয়ের অপেক্ষায়')}</span></span><ArrowUpRight className="h-4 w-4 text-violet-700" /></Link><Link to="/admin/reports" className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 transition hover:bg-slate-100"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-slate-700"><FileText className="h-4 w-4" /></span><span className="min-w-0 flex-1"><span className="block text-xs font-bold text-slate-800">{label('Review reporter submissions', 'রিপোর্টার প্রতিবেদন রিভিউ')}</span><span className="mt-0.5 block text-[10px] text-slate-500">{label('Editorial queue and feedback', 'সম্পাদকীয় কিউ ও মতামত')}</span></span><ArrowUpRight className="h-4 w-4 text-slate-500" /></Link><Link to="/admin/staff" className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 transition hover:bg-slate-100"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-slate-700"><UserRound className="h-4 w-4" /></span><span className="min-w-0 flex-1"><span className="block text-xs font-bold text-slate-800">{label('Manage staff directory', 'স্টাফ ডিরেক্টরি')}</span><span className="mt-0.5 block text-[10px] text-slate-500">{label('Roles and account status', 'রোল ও অ্যাকাউন্ট স্ট্যাটাস')}</span></span><ArrowUpRight className="h-4 w-4 text-slate-500" /></Link><Link to="/verify" className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 transition hover:bg-slate-100"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-slate-700"><BadgeCheck className="h-4 w-4" /></span><span className="min-w-0 flex-1"><span className="block text-xs font-bold text-slate-800">{label('Public ID verification', 'পাবলিক আইডি যাচাই')}</span><span className="mt-0.5 block text-[10px] text-slate-500">{label('Check a reporter credential', 'রিপোর্টার আইডি যাচাই করুন')}</span></span><ArrowUpRight className="h-4 w-4 text-slate-500" /></Link></div><div className="mt-5 rounded-xl border border-slate-100 p-3"><p className="text-[10px] font-bold uppercase tracking-[.14em] text-slate-400">{label('Access model', 'অ্যাক্সেস মডেল')}</p><p className="mt-2 text-xs leading-5 text-slate-600">{label('Admin controls sensitive actions. Editors can review records. Reporters manage only their own permitted profile information.', 'অ্যাডমিন সংবেদনশীল কার্যক্রম নিয়ন্ত্রণ করেন। এডিটর রেকর্ড পর্যালোচনা করেন। রিপোর্টাররা শুধু নিজের অনুমোদিত তথ্য পরিচালনা করেন।')}</p></div></section>
    </div>
  </div>;
}
