import { Link, Outlet, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { IdCard, ShieldCheck, Menu, X, Languages, ArrowUpRight } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';

export function SiteLayout() {
  const { profile, isEditor } = useAuth();
  const { lang, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const bn = lang === 'bn';

  useEffect(() => setOpen(false), [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 shadow-[0_2px_16px_rgba(15,23,42,.035)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 sm:px-8">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#21143e] text-violet-200 shadow-lg shadow-violet-900/15"><IdCard className="h-5 w-5" /></span>
            <span><span className="block text-[15px] font-extrabold tracking-[.12em] text-slate-950">NOVAMEDIA</span><span className="mt-0.5 block text-[9px] font-semibold uppercase tracking-[.19em] text-slate-500">{bn ? 'স্টাফ ও রিপোর্টার পোর্টাল' : 'STAFF & REPORTER PORTAL'}</span></span>
          </Link>

          <nav className="hidden items-center gap-2 md:flex">
            <Link to="/verify" className="mr-2 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-violet-800"><ShieldCheck className="h-4 w-4" />{bn ? 'প্রেস আইডি যাচাই' : 'Verify Press ID'}</Link>
            <button onClick={() => setLang(bn ? 'en' : 'bn')} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50"><Languages className="h-4 w-4" />{bn ? 'English' : 'বাংলা'}</button>
            {profile ? <Link to={isEditor ? '/admin/applications' : '/dashboard'} className="ml-2 inline-flex items-center gap-2 rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-violet-900/10 transition hover:bg-violet-800">{bn ? 'ড্যাশবোর্ড' : 'Dashboard'}<ArrowUpRight className="h-4 w-4" /></Link> : <><Link to="/login" className="ml-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:text-violet-800">{bn ? 'লগইন' : 'Sign in'}</Link><Link to="/register" className="rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-800">{bn ? 'আবেদন করুন' : 'Apply now'}</Link></>}
          </nav>

          <button className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden" onClick={() => setOpen((v) => !v)} aria-label="Toggle menu">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
        </div>
        {open && <nav className="border-t border-slate-100 bg-white px-5 py-4 shadow-lg md:hidden"><div className="flex flex-col gap-1"><Link to="/verify" className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700">{bn ? 'প্রেস আইডি যাচাই' : 'Verify Press ID'}</Link><button onClick={() => setLang(bn ? 'en' : 'bn')} className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-slate-700"><Languages className="h-4 w-4" />{bn ? 'English' : 'বাংলা'}</button>{profile ? <Link to={isEditor ? '/admin/applications' : '/dashboard'} className="rounded-lg bg-violet-700 px-3 py-2.5 text-sm font-bold text-white">{bn ? 'ড্যাশবোর্ড' : 'Dashboard'}</Link> : <><Link to="/login" className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700">{bn ? 'লগইন' : 'Sign in'}</Link><Link to="/register" className="rounded-lg bg-violet-700 px-3 py-2.5 text-sm font-bold text-white">{bn ? 'আবেদন করুন' : 'Apply now'}</Link></>}</div></nav>}
      </header>

      <main className="flex-1"><Outlet /></main>
      <footer className="border-t border-slate-200 bg-[#11152b] text-white"><div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 py-7 sm:flex-row sm:px-8"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-violet-200"><IdCard className="h-4 w-4" /></span><div><p className="text-xs font-extrabold tracking-[.13em]">NOVAMEDIA</p><p className="mt-0.5 text-[10px] text-slate-400">{bn ? 'স্টাফ ও রিপোর্টার ব্যবস্থাপনা' : 'Staff & Reporter Management'}</p></div></div><div className="text-xs text-slate-400">© {new Date().getFullYear()} NovaMedia. {bn ? 'সর্বস্বত্ব সংরক্ষিত।' : 'All rights reserved.'}</div><Link to="/verify" className="text-xs font-semibold text-violet-200 hover:text-white">{bn ? 'প্রেস আইডি যাচাই' : 'Credential verification'} →</Link></div></footer>
    </div>
  );
}
