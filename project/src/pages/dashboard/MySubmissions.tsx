import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { Spinner, EmptyState, formatDateTime } from '@/components/ui';
import { useI18n, statusLabel } from '@/lib/i18n';
import type { NewsArticle, ArticleStatus } from '@/lib/types';

const TABS: (ArticleStatus | 'all')[] = [
  'all',
  'draft',
  'submitted',
  'under_review',
  'approved',
  'published',
  'rejected',
];

const TAB_COLORS: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700',
  submitted: 'bg-sky-100 text-sky-800',
  under_review: 'bg-indigo-100 text-indigo-800',
  approved: 'bg-teal-100 text-teal-800',
  published: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-800',
};

export function MySubmissions() {
  const { profile } = useAuth();
  const { lang } = useI18n();
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<ArticleStatus | 'all'>('all');

  const label = (en: string, bn: string) => (lang === 'bn' ? bn : en);

  useEffect(() => {
    (async () => {
      if (!profile) return;
      setLoading(true);
      let query = supabase
        .from('news_articles')
        .select('*')
        .eq('author_id', profile.id)
        .order('updated_at', { ascending: false });
      if (tab !== 'all') query = query.eq('status', tab);
      const { data } = await query;
      setArticles(data ?? []);
      setLoading(false);
    })();
  }, [profile, tab]);

  const tabName = (s: ArticleStatus | 'all') => {
    if (s === 'all') return label('All', 'সব');
    const map: Record<ArticleStatus, [string, string]> = {
      draft: ['Draft', 'ড্রাফট'],
      submitted: ['Pending Review', 'পর্যালোচনার অপেক্ষায়'],
      under_review: ['Under Review', 'পর্যালোচনাধীন'],
      approved: ['Approved', 'অনুমোদিত'],
      published: ['Published', 'প্রকাশিত'],
      rejected: ['Rejected', 'বাতিল'],
    };
    return lang === 'bn' ? map[s][1] : map[s][0];
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-brand-950">
        {label('My Submissions', 'আমার জমাসমূহ')}
      </h1>

      <div className="mt-4 flex flex-wrap gap-2">
        {TABS.map((tb) => (
          <button
            key={tb}
            onClick={() => setTab(tb)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              tab === tb
                ? 'bg-brand-600 text-white'
                : 'bg-white text-slate-600 hover:bg-brand-50'
            }`}
          >
            {tabName(tb)}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner />
      ) : articles.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title={label('Nothing here yet', 'এখনো কিছু নেই')}
            hint={label(
              'Saved drafts and submitted stories appear in this list.',
              'সংরক্ষিত ড্রাফট ও জমা দেওয়া সংবাদ এখানে দেখা যাবে।'
            )}
          />
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {articles.map((a) => (
            <li
              key={a.id}
              className="flex flex-col gap-2 rounded-xl bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-slate-900">{a.headline}</h2>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      TAB_COLORS[a.status]
                    }`}
                  >
                    {tabName(a.status)}
                  </span>
                  {a.is_breaking && (
                    <span className="rounded bg-red-600 px-2 py-0.5 text-xs font-semibold text-white">
                      {label('BREAKING', 'ব্রেকিং')}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {a.category} · {formatDateTime(a.updated_at)}
                  {a.published_at && ` · ${formatDateTime(a.published_at)}`}
                </p>
                {a.review_note && (
                  <p className="mt-2 rounded bg-amber-50 px-3 py-2 text-sm text-amber-900">
                    {label('Editor note', 'সম্পাদকের নোট')}: {a.review_note}
                  </p>
                )}
              </div>
              {a.status === 'published' && <span className="shrink-0 text-xs font-semibold text-emerald-700">{label('Published', 'প্রকাশিত')}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
