import { useEffect, useMemo, useState } from 'react';
import { Check, Eye, FileText, Send, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { recordAudit } from '@/lib/audit';
import { Alert, EmptyState, Spinner, formatDateTime } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { ArticleStatus, NewsArticle } from '@/lib/types';

const FILTERS: Array<ArticleStatus | 'all'> = ['all', 'submitted', 'under_review', 'approved', 'published', 'rejected', 'draft'];

export function AdminReports() {
  const { profile } = useAuth();
  const { lang } = useI18n();
  const [items, setItems] = useState<NewsArticle[]>([]);
  const [filter, setFilter] = useState<ArticleStatus | 'all'>('submitted');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const bn = lang === 'bn';
  const label = (en: string, bangla: string) => bn ? bangla : en;

  async function load() {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase.from('news_articles').select('*').order('created_at', { ascending: false }).limit(300);
    if (error) setError(error.message);
    else setItems((data ?? []) as NewsArticle[]);
    setLoading(false);
  }

  useEffect(() => { void load(); }, []);

  const visible = useMemo(() => filter === 'all' ? items : items.filter((item) => item.status === filter), [items, filter]);
  const counts = useMemo(() => FILTERS.reduce<Record<string, number>>((acc, key) => {
    acc[key] = key === 'all' ? items.length : items.filter((item) => item.status === key).length;
    return acc;
  }, {}), [items]);

  async function transition(item: NewsArticle, status: ArticleStatus) {
    const note = (notes[item.id] ?? '').trim();
    if (status === 'rejected' && !note) {
      setError(label('Add an editor note before rejecting this report.', 'প্রতিবেদন বাতিল করার আগে সম্পাদকের নোট লিখুন।'));
      return;
    }
    setBusyId(item.id);
    setError(null);
    setSuccess(null);
    const updates: Record<string, unknown> = {
      status,
      review_note: note || item.review_note || null,
    };
    if (status === 'published') updates.published_at = new Date().toISOString();
    if (status === 'submitted' || status === 'under_review') updates.published_at = null;

    const { error } = await supabase.from('news_articles').update(updates).eq('id', item.id);
    if (error) {
      setError(error.message);
    } else {
      await recordAudit('report_status_changed', `${item.headline} → ${status}`);
      setSuccess(label(`Updated: ${item.headline}`, `আপডেট হয়েছে: ${item.headline}`));
      await load();
    }
    setBusyId(null);
  }

  if (loading) return <Spinner label={label('Loading report queue…', 'প্রতিবেদন তালিকা লোড হচ্ছে…')} />;

  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[11px] font-bold uppercase tracking-[.18em] text-violet-700">{label('EDITORIAL WORKSPACE', 'সম্পাদকীয় ওয়ার্কস্পেস')}</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">{label('Report review queue', 'প্রতিবেদন পর্যালোচনা')}</h1><p className="mt-2 text-sm text-slate-500">{label('Review internal reporter submissions, leave feedback and manage editorial status.', 'রিপোর্টারদের জমা দেওয়া প্রতিবেদন যাচাই করুন, মতামত দিন এবং সম্পাদকীয় স্ট্যাটাস পরিচালনা করুন।')}</p></div><button onClick={() => void load()} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50">{label('Refresh queue', 'রিফ্রেশ')}</button></div>
    {error && <Alert kind="error">{error}</Alert>}{success && <Alert kind="success">{success}</Alert>}
    <div className="flex flex-wrap gap-2">{FILTERS.map((key) => <button key={key} onClick={() => setFilter(key)} className={`rounded-full px-3.5 py-2 text-xs font-bold transition ${filter === key ? 'bg-violet-700 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-violet-200 hover:text-violet-800'}`}>{key === 'all' ? label('All', 'সব') : key.replace('_', ' ')} <span className="ml-1 opacity-70">{counts[key] ?? 0}</span></button>)}</div>
    {visible.length === 0 ? <EmptyState title={label('No reports in this queue', 'এই তালিকায় কোনো প্রতিবেদন নেই')} hint={label('New reporter submissions will appear here.', 'নতুন প্রতিবেদন জমা হলে এখানে দেখা যাবে।')} /> : <div className="space-y-4">{visible.map((item) => <article key={item.id} className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_28px_rgba(25,28,54,.035)]"><div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 px-5 py-4"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-700"><FileText className="h-4 w-4" /></span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-600">{item.status.replace('_', ' ')}</span><span className="text-[11px] text-slate-400">{item.category}</span></div><h2 className="mt-3 text-base font-bold text-slate-900">{item.headline}</h2><p className="mt-1 text-xs text-slate-500">{item.author_name || label('Reporter', 'রিপোর্টার')} · {item.district || '—'}{item.upazila ? `, ${item.upazila}` : ''} · {formatDateTime(item.created_at)}</p></div>{item.photo_url && <img src={item.photo_url} alt="" className="h-20 w-28 rounded-xl object-cover" />}</div>
      <div className="grid gap-4 px-5 py-4 md:grid-cols-[1fr_280px]"><div className="min-w-0"><p className="text-sm leading-6 text-slate-700">{item.summary || item.body || label('No report summary provided.', 'প্রতিবেদনের সারসংক্ষেপ দেওয়া হয়নি।')}</p>{item.body && item.summary && <details className="mt-3"><summary className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-violet-700"><Eye className="h-3.5 w-3.5" />{label('Read full report', 'সম্পূর্ণ প্রতিবেদন পড়ুন')}</summary><p className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-7 text-slate-700">{item.body}</p></details>}{item.review_note && <p className="mt-3 rounded-xl border border-amber-100 bg-amber-50 p-3 text-xs leading-5 text-amber-900"><strong>{label('Previous editor note:', 'আগের সম্পাদকের নোট:')}</strong> {item.review_note}</p>}</div>
      <div className="space-y-3"><label className="block"><span className="text-[11px] font-bold text-slate-600">{label('Editor note / feedback', 'সম্পাদকের নোট / মতামত')}</span><textarea rows={3} value={notes[item.id] ?? item.review_note ?? ''} onChange={(e) => setNotes((current) => ({ ...current, [item.id]: e.target.value }))} placeholder={label('Write feedback for the reporter…', 'রিপোর্টারের জন্য মতামত লিখুন…')} className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-xs leading-5 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100" /></label><div className="flex flex-wrap gap-2">{item.status === 'submitted' && <button disabled={busyId === item.id} onClick={() => void transition(item, 'under_review')} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"><Eye className="h-3.5 w-3.5" />{label('Start review', 'রিভিউ শুরু')}</button>}{['submitted', 'under_review'].includes(item.status) && <button disabled={busyId === item.id} onClick={() => void transition(item, 'approved')} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50"><Check className="h-3.5 w-3.5" />{label('Approve', 'অনুমোদন')}</button>}{item.status === 'approved' && <button disabled={busyId === item.id} onClick={() => void transition(item, 'published')} className="inline-flex items-center gap-1.5 rounded-lg bg-violet-700 px-3 py-2 text-[11px] font-bold text-white hover:bg-violet-800 disabled:opacity-50"><Send className="h-3.5 w-3.5" />{label('Publish', 'প্রকাশ')}</button>}{['submitted', 'under_review', 'approved'].includes(item.status) && <button disabled={busyId === item.id} onClick={() => void transition(item, 'rejected')} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-[11px] font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"><X className="h-3.5 w-3.5" />{label('Reject', 'বাতিল')}</button>}{item.status === 'rejected' && <button disabled={busyId === item.id} onClick={() => void transition(item, 'under_review')} className="rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{label('Reopen review', 'পুনরায় রিভিউ')}</button>}</div><p className="text-[10px] leading-4 text-slate-400">{label('Only editors and administrators can change editorial status.', 'শুধু এডিটর ও অ্যাডমিন সম্পাদকীয় স্ট্যাটাস পরিবর্তন করতে পারবেন।')}</p></div></div>
    </article>)}</div>}
  </div>;
}
