import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard, UserRound, IdCard, UsersRound, ShieldCheck,
  ScrollText, Mail, ExternalLink, LogOut, Menu, X, Languages,
  ChevronRight, ClipboardList, FileText,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { Alert, StatusBadge } from '@/components/ui';

function PendingNotice() {
  const { profile } = useAuth();
  const { lang } = useI18n();
  if (!profile || profile.role !== 'reporter') return null;
  const bn = lang === 'bn';

  if (profile.status === 'pending') return <Alert kind="warning"><strong>{bn ? 'আবেদন পর্যালোচনাধীন।' : 'Application pending.'}</strong> {bn ? 'আপনার আবেদন প্রশাসন যাচাই করছে। অনুমোদন না পাওয়া পর্যন্ত প্রেস আইডি ডাউনলোড ও সীমাবদ্ধ কার্যক্রম বন্ধ থাকবে।' : 'Your application is being reviewed. Press ID downloads and restricted actions remain locked until approval.'}</Alert>;
  if (profile.status === 'suspended' || profile.status === 'temporarily_suspended') return <Alert kind="error"><strong>{bn ? 'অ্যাকাউন্ট স্থগিত।' : 'Account suspended.'}</strong> {bn ? 'আপনার অ্যাক্সেস সীমিত করা হয়েছে। বিস্তারিত জানতে প্রশাসনের সঙ্গে যোগাযোগ করুন।' : 'Your access is restricted. Contact the administration for details.'}</Alert>;
  if (profile.status === 'rejected') return <Alert kind="error"><strong>{bn ? 'আবেদন বাতিল হয়েছে।' : 'Application rejected.'}</strong> {profile.rejection_reason || (bn ? 'বিস্তারিত জানতে প্রশাসনের সঙ্গে যোগাযোগ করুন।' : 'Contact the administration for details.')}</Alert>;
  if (profile.status === 'expired') return <Alert kind="warning"><strong>{bn ? 'আইডির মেয়াদ শেষ।' : 'Credential expired.'}</strong> {bn ? 'নবায়নের জন্য প্রশাসনের সঙ্গে যোগাযোগ করুন।' : 'Contact the administration for renewal.'}</Alert>;
  return null;
}

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { profile, isAdmin, isEditor, signOut } = useAuth();
  const { lang, setLang } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);
  if (!profile) return null;
  const bn = lang === 'bn';

  const reporterLinks = [
    { to: '/dashboard', label: bn ? 'ওভারভিউ' : 'Overview', icon: LayoutDashboard },
    { to: '/dashboard/profile', label: bn ? 'আমার প্রোফাইল' : 'My profile', icon: UserRound },
    { to: '/dashboard/submit', label: bn ? 'রিপোর্ট জমা' : 'Submit report', icon: FileText },
    { to: '/dashboard/submissions', label: bn ? 'আমার জমাসমূহ' : 'My submissions', icon: ClipboardList },
    { to: '/dashboard/id-card', label: bn ? 'প্রেস আইডি ও QR' : 'Press ID & QR', icon: IdCard },
  ];
  const adminLinks = [
    { to: '/admin', label: bn ? 'ওভারভিউ' : 'Overview', icon: LayoutDashboard },
    { to: '/admin/reports', label: bn ? 'প্রতিবেদন রিভিউ' : 'Report review', icon: FileText },
    { to: '/admin/applications', label: bn ? 'আবেদনসমূহ' : 'Applications', icon: ClipboardList },
    { to: '/admin/staff', label: bn ? 'স্টাফ ও রিপোর্টার' : 'Staff & reporters', icon: UsersRound },
    { to: '/admin/invitations', label: bn ? 'স্টাফ আমন্ত্রণ' : 'Staff invitations', icon: Mail },
    { to: '/admin/audit', label: bn ? 'অডিট লগ' : 'Audit log', icon: ScrollText },
  ];
  const links = isAdmin ? adminLinks : isEditor ? adminLinks.slice(0, 4) : reporterLinks;

  const navigation = <>
    <div className="px-3 pb-3 pt-2"><p className="px-3 text-[10px] font-bold uppercase tracking-[.18em] text-slate-400">{isEditor ? (bn ? 'স্টাফ ওয়ার্কস্পেস' : 'STAFF WORKSPACE') : (bn ? 'রিপোর্টার ওয়ার্কস্পেস' : 'REPORTER WORKSPACE')}</p></div>
    <nav className="space-y-1">{links.map((item) => <NavLink key={item.to} to={item.to} end={item.to === '/dashboard'} onClick={() => setMobileOpen(false)} className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition ${isActive ? 'bg-violet-700 text-white shadow-md shadow-violet-900/15' : 'text-slate-600 hover:bg-violet-50 hover:text-violet-800'}`}><item.icon className="h-[17px] w-[17px]" /><span className="flex-1">{item.label}</span><ChevronRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-60" /></NavLink>)}</nav>
    <div className="mt-5 border-t border-slate-100 pt-4"><Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-slate-500 hover:bg-slate-50"><ExternalLink className="h-4 w-4" />{bn ? 'পাবলিক পোর্টাল' : 'Public portal'}</Link><button onClick={() => setLang(bn ? 'en' : 'bn')} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold text-slate-500 hover:bg-slate-50"><Languages className="h-4 w-4" />{bn ? 'Switch to English' : 'বাংলায় দেখুন'}</button></div>
  </>;

  return (
    <div className="min-h-screen bg-[#f5f6fb]">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl"><div className="mx-auto flex h-[68px] max-w-[1600px] items-center justify-between px-4 sm:px-6 lg:px-8"><div className="flex items-center gap-3"><button onClick={() => setMobileOpen(!mobileOpen)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open navigation">{mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button><Link to="/" className="flex items-center gap-2.5"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#21143e] text-violet-200"><IdCard className="h-[18px] w-[18px]" /></span><span><span className="block text-[13px] font-extrabold tracking-[.12em] text-slate-950">NOVAMEDIA</span><span className="block text-[9px] font-semibold uppercase tracking-[.15em] text-slate-400">{bn ? 'ম্যানেজমেন্ট পোর্টাল' : 'MANAGEMENT PORTAL'}</span></span></Link><span className="ml-3 hidden h-7 w-px bg-slate-200 md:block" /><span className="hidden text-xs font-semibold text-slate-500 md:block">{isAdmin ? (bn ? 'অ্যাডমিন কনসোল' : 'Admin console') : isEditor ? (bn ? 'এডিটর ওয়ার্কস্পেস' : 'Editor workspace') : (bn ? 'রিপোর্টার পোর্টাল' : 'Reporter portal')}</span></div><div className="flex items-center gap-3"><div className="hidden text-right sm:block"><p className="text-xs font-bold text-slate-800">{profile.full_name || profile.role}</p><p className="mt-0.5 text-[10px] capitalize text-slate-400">{profile.role}</p></div><div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-800">{(profile.full_name || 'U').trim().charAt(0).toUpperCase()}</div><div className="hidden sm:block"><StatusBadge status={profile.status} /></div><button onClick={() => signOut()} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"><LogOut className="h-4 w-4" /><span className="hidden sm:inline">{bn ? 'সাইন আউট' : 'Sign out'}</span></button></div></div></header>
      <div className="mx-auto flex max-w-[1600px]">
        <aside className="sticky top-[68px] hidden h-[calc(100vh-68px)] w-[252px] shrink-0 border-r border-slate-200/80 bg-white px-4 py-6 lg:block">{navigation}<div className="absolute bottom-6 left-4 right-4 rounded-2xl bg-[#f7f5fc] p-4"><div className="flex items-center gap-2 text-violet-800"><ShieldCheck className="h-4 w-4" /><span className="text-[11px] font-bold">{bn ? 'নিরাপদ অ্যাক্সেস' : 'SECURE ACCESS'}</span></div><p className="mt-2 text-[11px] leading-5 text-slate-500">{bn ? 'আপনার ভূমিকা অনুযায়ী অনুমতি নির্ধারিত।' : 'Permissions are enforced by your assigned role.'}</p></div></aside>
        {mobileOpen && <div className="fixed inset-0 z-50 bg-slate-950/30 lg:hidden" onClick={() => setMobileOpen(false)}><aside className="h-full w-[min(82vw,300px)] bg-white px-4 py-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>{navigation}</aside></div>}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-9"><div className="mx-auto max-w-6xl space-y-6"><PendingNotice />{children}</div></main>
      </div>
    </div>
  );
}
