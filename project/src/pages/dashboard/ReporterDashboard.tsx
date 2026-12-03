import { CheckCircle2, IdCard, UserRound, ShieldCheck, FileCheck2, ArrowUpRight, Clock3, MapPin, FileText, ClipboardList } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { StatusBadge, formatDate } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export function ReporterDashboard() {
  const { profile } = useAuth();
  const { lang } = useI18n();
  if (!profile) return null;
  const bn = lang === 'bn';
  const approved = profile.status === 'approved';
  const label = (en: string, bangla: string) => bn ? bangla : en;

  const stats = [
    { label: label('Account status', 'অ্যাকাউন্টের অবস্থা'), value: <StatusBadge status={profile.status} />, icon: CheckCircle2 },
    { label: label('Reporter ID', 'রিপোর্টার আইডি'), value: profile.reporter_id || label('Assigned after approval', 'অনুমোদনের পর দেওয়া হবে'), icon: IdCard },
    { label: label('Application reference', 'আবেদন নম্বর'), value: profile.application_no || '—', icon: FileCheck2 },
  ];

  const actions = [
    { to: '/dashboard/profile', title: label('My profile', 'আমার প্রোফাইল'), desc: label('Review your personal and contact information.', 'আপনার ব্যক্তিগত ও যোগাযোগের তথ্য দেখুন।'), icon: UserRound, tag: label('PROFILE', 'প্রোফাইল'), tone: 'violet' },
    { to: '/dashboard/id-card', title: label('Press ID & QR', 'প্রেস আইডি ও QR'), desc: label('View your credential and download a print-ready card.', 'আপনার পরিচয়পত্র দেখুন ও প্রিন্ট-রেডি কার্ড ডাউনলোড করুন।'), icon: IdCard, tag: approved ? label('AVAILABLE', 'পাওয়া যাচ্ছে') : label('LOCKED', 'লকড'), tone: 'emerald', disabled: !approved },
    { to: '/dashboard/submit', title: label('Submit report', 'প্রতিবেদন জমা'), desc: label('Send a report to the editorial team for review.', 'সম্পাদকীয় টিমের পর্যালোচনার জন্য প্রতিবেদন জমা দিন।'), icon: FileText, tag: approved ? label('AVAILABLE', 'পাওয়া যাচ্ছে') : label('LOCKED', 'লকড'), tone: 'violet', disabled: !approved },
    { to: '/dashboard/submissions', title: label('My submissions', 'আমার জমাসমূহ'), desc: label('Track drafts, submitted reports and editor feedback.', 'ড্রাফট, জমা দেওয়া প্রতিবেদন ও সম্পাদকের মতামত দেখুন।'), icon: ClipboardList, tag: label('HISTORY', 'ইতিহাস'), tone: 'slate' },
    { to: '/verify', title: label('Verify credential', 'আইডি যাচাই'), desc: label('Open the public page used to verify your QR code.', 'আপনার QR যাচাইয়ের পাবলিক পেজ খুলুন।'), icon: ShieldCheck, tag: label('PUBLIC', 'পাবলিক'), tone: 'slate' },
  ];

  return <div className="space-y-7">
    <section className="relative overflow-hidden rounded-3xl bg-[#21143e] p-6 text-white shadow-xl shadow-violet-950/10 sm:p-8"><div className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-violet-500/25 blur-3xl" /><div className="relative flex flex-wrap items-start justify-between gap-5"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-violet-200">{label('REPORTER WORKSPACE', 'রিপোর্টার ওয়ার্কস্পেস')}</p><h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{label(`Welcome, ${profile.full_name || 'Reporter'}`, `স্বাগতম, ${profile.full_name || 'রিপোর্টার'}`)}</h1><p className="mt-2 text-sm text-violet-100/75">{label('Your accreditation and profile information at a glance.', 'আপনার অ্যাক্রেডিটেশন ও প্রোফাইলের তথ্য এক নজরে।')}</p></div><div className="rounded-2xl border border-white/15 bg-white/[.08] px-4 py-3 backdrop-blur"><p className="text-[10px] font-semibold uppercase tracking-[.15em] text-violet-200">{label('Member since', 'সদস্য হয়েছেন')}</p><p className="mt-1 text-sm font-semibold">{formatDate(profile.created_at)}</p></div></div><div className="relative mt-7 flex flex-wrap items-center gap-3 border-t border-white/10 pt-5"><span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold"><span className={`h-2 w-2 rounded-full ${approved ? 'bg-emerald-300' : 'bg-amber-300'}`} />{label('Current status', 'বর্তমান অবস্থা')}</span><StatusBadge status={profile.status} />{profile.district && <span className="inline-flex items-center gap-1.5 text-xs text-violet-100/70"><MapPin className="h-3.5 w-3.5" />{profile.district}{profile.upazila ? ` · ${profile.upazila}` : ''}</span>}</div></section>

    <section className="grid gap-4 sm:grid-cols-3">{stats.map(({ label: title, value, icon: Icon }) => <div key={title} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_rgba(25,28,54,.035)]"><div className="flex items-center justify-between"><p className="text-xs font-semibold text-slate-500">{title}</p><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-700"><Icon className="h-4 w-4" /></span></div><div className="mt-4 min-h-7 text-sm font-bold text-slate-900">{value}</div></div>)}</section>

    <section><div className="mb-4 flex items-end justify-between gap-3"><div><h2 className="text-lg font-bold text-slate-950">{label('Your workspace', 'আপনার ওয়ার্কস্পেস')}</h2><p className="mt-1 text-xs text-slate-500">{label('Quick access to your reporter services.', 'রিপোর্টার সেবাগুলোতে দ্রুত প্রবেশ করুন।')}</p></div></div><div className="grid gap-4 md:grid-cols-3">{actions.map(({ to, title, desc, icon: Icon, tag, tone, disabled }) => <Link key={to} to={to} aria-disabled={disabled || undefined} onClick={(e) => { if (disabled) e.preventDefault(); }} className={`group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_rgba(25,28,54,.035)] transition ${disabled ? 'cursor-not-allowed opacity-60' : 'hover:-translate-y-1 hover:border-violet-200 hover:shadow-lg'}`}><div className="flex items-start justify-between"><span className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone === 'violet' ? 'bg-violet-50 text-violet-700' : tone === 'emerald' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'}`}><Icon className="h-5 w-5" /></span><span className="rounded-full bg-slate-50 px-2.5 py-1 text-[9px] font-bold tracking-[.1em] text-slate-500">{tag}</span></div><h3 className="mt-5 font-bold text-slate-900">{title}</h3><p className="mt-2 min-h-10 text-xs leading-5 text-slate-500">{desc}</p><div className="mt-4 flex items-center gap-1 text-xs font-bold text-violet-700">{label('Open', 'খুলুন')}<ArrowUpRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></div></Link>)}</div></section>

    {!approved && <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5"><Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" /><div><p className="text-sm font-bold text-amber-950">{label('Your account is not fully active yet', 'আপনার অ্যাকাউন্ট এখনো সম্পূর্ণ সক্রিয় নয়')}</p><p className="mt-1 text-xs leading-5 text-amber-800">{label('You can review your application and update information when permitted. Your press ID and restricted reporter actions become available after approval.', 'আপনি আবেদন ও অনুমোদিত তথ্য দেখতে পারবেন। অনুমোদনের পর প্রেস আইডি ও সীমাবদ্ধ রিপোর্টার কার্যক্রম চালু হবে।')}</p></div></div>}
  </div>;
}
