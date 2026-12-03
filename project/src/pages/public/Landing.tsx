import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  ClipboardCheck,
  FileCheck2,
  IdCard,
  LockKeyhole,
  QrCode,
  ShieldCheck,
  UserRoundPlus,
  UsersRound,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';

const workflow = [
  {
    icon: UserRoundPlus,
    step: '01',
    title: 'Apply online',
    bn: 'অনলাইনে আবেদন',
    body: 'Create your account and submit your reporter information for review.',
    bodyBn: 'অ্যাকাউন্ট খুলে প্রয়োজনীয় তথ্য ও ছবি দিয়ে রিপোর্টার আবেদন জমা দিন।',
  },
  {
    icon: ClipboardCheck,
    step: '02',
    title: 'Review & approval',
    bn: 'যাচাই ও অনুমোদন',
    body: 'The administration verifies your details and records the decision.',
    bodyBn: 'প্রশাসন আপনার তথ্য যাচাই করে অনুমোদন বা সিদ্ধান্ত জানাবে।',
  },
  {
    icon: IdCard,
    step: '03',
    title: 'Receive your press ID',
    bn: 'প্রেস আইডি সংগ্রহ',
    body: 'Approved reporters receive a unique ID card with a secure QR code.',
    bodyBn: 'অনুমোদিত রিপোর্টার ইউনিক আইডি কার্ড ও নিরাপদ QR কোড পাবেন।',
  },
  {
    icon: QrCode,
    step: '04',
    title: 'Live verification',
    bn: 'তাৎক্ষণিক যাচাই',
    body: 'Anyone can verify the current credential status using the QR code.',
    bodyBn: 'QR স্ক্যান করে যে কেউ পরিচয়পত্রের সর্বশেষ অবস্থা যাচাই করতে পারবেন।',
  },
];

const capabilities = [
  { icon: UsersRound, title: 'Reporter directory', bn: 'রিপোর্টার ডিরেক্টরি', desc: 'Centralized staff and reporter records with role-based access.', descBn: 'কেন্দ্রীয় কর্মী ও রিপোর্টার তালিকা, নিয়ন্ত্রিত অ্যাক্সেসসহ।' },
  { icon: ClipboardCheck, title: 'Application control', bn: 'আবেদন ব্যবস্থাপনা', desc: 'Review, approve, reject and track every application.', descBn: 'প্রতিটি আবেদন যাচাই, অনুমোদন, বাতিল ও ট্র্যাক করুন।' },
  { icon: BadgeCheck, title: 'Credential lifecycle', bn: 'আইডি ব্যবস্থাপনা', desc: 'Manage active, suspended and expired press credentials.', descBn: 'সক্রিয়, স্থগিত ও মেয়াদোত্তীর্ণ পরিচয়পত্র পরিচালনা করুন।' },
  { icon: QrCode, title: 'Public QR verification', bn: 'QR যাচাই', desc: 'A live verification page without exposing private records.', descBn: 'ব্যক্তিগত তথ্য প্রকাশ না করেই লাইভ পরিচয় যাচাই।' },
  { icon: IdCard, title: 'Print-ready ID cards', bn: 'প্রিন্ট-রেডি আইডি কার্ড', desc: 'Generate a press card with a unique reporter ID and QR.', descBn: 'ইউনিক রিপোর্টার আইডি ও QR-সহ প্রেস কার্ড তৈরি করুন।' },
  { icon: LockKeyhole, title: 'Account security', bn: 'অ্যাকাউন্ট নিরাপত্তা', desc: 'Separate admin, editor and reporter permissions.', descBn: 'অ্যাডমিন, এডিটর ও রিপোর্টারের আলাদা অনুমতি।' },
];

export function Landing() {
  const { profile } = useAuth();
  const { lang } = useI18n();
  const bn = lang === 'bn';

  return (
    <div className="overflow-hidden bg-[#f7f8fc] text-slate-900">
      <section className="relative isolate bg-[#11152b] text-white">
        <div className="absolute inset-0 -z-10 opacity-30" aria-hidden="true">
          <div className="absolute -right-24 -top-40 h-[30rem] w-[30rem] rounded-full bg-violet-600 blur-[110px]" />
          <div className="absolute -bottom-48 left-0 h-[26rem] w-[26rem] rounded-full bg-indigo-500 blur-[120px]" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.045)_1px,transparent_1px)] bg-[size:46px_46px]" />
        </div>
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.12fr_.88fr] lg:py-28">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-2 text-xs font-semibold tracking-[.16em] text-violet-100">
              <ShieldCheck className="h-4 w-4" /> {bn ? 'ডিজিটাল প্রেস অ্যাক্রেডিটেশন' : 'DIGITAL PRESS ACCREDITATION'}
            </div>
            <h1 className="mt-7 max-w-3xl text-4xl font-semibold leading-[1.12] tracking-tight sm:text-5xl lg:text-[3.7rem]">
              {bn ? <>রিপোর্টার ও স্টাফ ব্যবস্থাপনা, <span className="text-violet-300">একটি নির্ভরযোগ্য প্ল্যাটফর্মে।</span></> : <>Reporter operations, <span className="text-violet-300">organized and verified.</span></>}
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
              {bn
                ? 'আবেদন গ্রহণ থেকে অনুমোদন, স্টাফ ডিরেক্টরি, প্রেস আইডি তৈরি এবং QR যাচাই—প্রতিটি ধাপ পরিচালনা করুন একটি নিরাপদ কেন্দ্রীয় পোর্টাল থেকে।'
                : 'Manage reporter applications, staff records, approvals, press credentials and live QR verification through one secure operations portal.'}
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to={profile ? '/dashboard' : '/register'} className="group inline-flex items-center gap-2 rounded-xl bg-violet-400 px-5 py-3.5 text-sm font-bold text-[#17152d] shadow-lg shadow-violet-950/30 transition hover:-translate-y-0.5 hover:bg-violet-300">
                {profile ? (bn ? 'ড্যাশবোর্ডে যান' : 'Open dashboard') : (bn ? 'রিপোর্টার আবেদন করুন' : 'Apply as a reporter')}
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </Link>
              <Link to="/verify" className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10">
                <QrCode className="h-4 w-4" /> {bn ? 'প্রেস আইডি যাচাই' : 'Verify a press ID'}
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/10 pt-6 text-xs font-medium text-slate-400">
              <span className="inline-flex items-center gap-2"><LockKeyhole className="h-4 w-4 text-violet-300" />{bn ? 'নিয়ন্ত্রিত অ্যাক্সেস' : 'Role-based access'}</span>
              <span className="inline-flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-violet-300" />{bn ? 'লাইভ যাচাই' : 'Live credential status'}</span>
              <span className="inline-flex items-center gap-2"><Building2 className="h-4 w-4 text-violet-300" />{bn ? 'কেন্দ্রীয় ব্যবস্থাপনা' : 'Centralized operations'}</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[32rem]">
            <div className="absolute -inset-5 rounded-[2rem] bg-violet-500/20 blur-2xl" />
            <div className="relative rounded-[1.7rem] border border-white/15 bg-[#202541]/90 p-4 shadow-2xl backdrop-blur-xl sm:p-5">
              <div className="flex items-center justify-between border-b border-white/10 px-1 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-400 text-[#17152d]"><IdCard className="h-5 w-5" /></div>
                  <div><p className="text-sm font-bold">NovaMedia</p><p className="mt-0.5 text-[11px] text-slate-400">{bn ? 'অ্যাডমিন কনসোল' : 'ADMIN CONSOLE'}</p></div>
                </div>
                <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-200">● SYSTEM READY</span>
              </div>
              <div className="grid grid-cols-2 gap-3 py-4">
                {[
                  { label: bn ? 'মোট রিপোর্টার' : 'Total reporters', value: '—', note: bn ? 'লাইভ ডেটা' : 'Live database' },
                  { label: bn ? 'অপেক্ষমাণ আবেদন' : 'Pending applications', value: '—', note: bn ? 'রিভিউ প্রয়োজন' : 'Needs review' },
                  { label: bn ? 'সক্রিয় আইডি' : 'Active credentials', value: '—', note: bn ? 'অনুমোদিত' : 'Approved' },
                  { label: bn ? 'স্থগিত অ্যাকাউন্ট' : 'Restricted accounts', value: '—', note: bn ? 'অ্যাক্সেস সীমিত' : 'Access restricted' },
                ].map((stat) => <div key={stat.label} className="rounded-2xl border border-white/[0.08] bg-white/[0.045] p-4"><p className="text-[11px] text-slate-400">{stat.label}</p><p className="mt-3 text-2xl font-semibold tracking-tight text-white">{stat.value}</p><p className="mt-1 text-[10px] text-violet-200/70">{stat.note}</p></div>)}
              </div>
              <div className="rounded-2xl border border-white/[0.08] bg-[#171c35] p-4">
                <div className="mb-4 flex items-center justify-between"><p className="text-xs font-semibold text-slate-200">{bn ? 'আবেদন প্রক্রিয়া' : 'Application workflow'}</p><span className="text-[10px] text-slate-500">01 — 04</span></div>
                <div className="flex items-center gap-2">
                  {['Apply', 'Review', 'Approve', 'Verify'].map((item, index) => <div key={item} className="flex min-w-0 flex-1 flex-col items-center gap-2"><div className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${index === 3 ? 'bg-emerald-300 text-emerald-950' : 'bg-violet-300 text-violet-950'}`}>{index + 1}</div><span className="text-[9px] font-medium text-slate-400">{item}</span></div>)}
                </div>
                <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full w-3/4 rounded-full bg-gradient-to-r from-violet-400 to-emerald-300" /></div>
              </div>
              <p className="px-1 pt-4 text-center text-[10px] text-slate-500">{bn ? 'ডেমো প্রিভিউ — আপনার ডেটা ড্যাশবোর্ডে দেখা যাবে' : 'Interface preview — live records appear after sign-in'}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-violet-700">{bn ? 'একটি সমন্বিত সিস্টেম' : 'ONE CONNECTED SYSTEM'}</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">{bn ? 'রিপোর্টার ব্যবস্থাপনার প্রতিটি ধাপ' : 'Everything your reporter operations need'}</h2>
          <p className="mt-4 leading-7 text-slate-600">{bn ? 'আলাদা আলাদা ফাইল বা ম্যানুয়াল রেকর্ড নয়—আবেদন থেকে পরিচয় যাচাই পর্যন্ত সবকিছু একই জায়গায়।' : 'Move away from scattered spreadsheets and manual records. Keep the complete credential lifecycle in one place.'}</p>
        </div>
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {capabilities.map(({ icon: Icon, title, bn: titleBn, desc, descBn }, i) => <div key={title} className="group rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_28px_rgba(25,28,54,.035)] transition hover:-translate-y-1 hover:border-violet-200 hover:shadow-[0_18px_38px_rgba(45,25,85,.09)]"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700 transition group-hover:bg-violet-600 group-hover:text-white"><Icon className="h-5 w-5" /></div><h3 className="mt-5 text-base font-bold text-slate-900">{bn ? titleBn : title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{bn ? descBn : desc}</p><div className="mt-5 h-px w-10 bg-violet-300 transition-all group-hover:w-16" /></div>)}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-[.75fr_1.25fr]">
            <div><p className="text-xs font-bold uppercase tracking-[.2em] text-violet-700">{bn ? 'সহজ প্রক্রিয়া' : 'SIMPLE WORKFLOW'}</p><h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">{bn ? 'আবেদন থেকে যাচাই—চারটি ধাপ' : 'From application to verification in four steps'}</h2><p className="mt-4 max-w-md text-sm leading-7 text-slate-600">{bn ? 'প্রতিটি ধাপে পরিষ্কার স্ট্যাটাস ও দায়িত্ব নির্ধারিত থাকে, যাতে আবেদনকারী এবং প্রশাসন দুপক্ষই আপডেট থাকতে পারে।' : 'Clear status at every stage keeps applicants and administrators aligned, with a traceable decision history.'}</p></div>
            <div className="grid gap-3 sm:grid-cols-2">{workflow.map(({ icon: Icon, step, title, bn: titleBn, body, bodyBn }) => <div key={step} className="flex gap-4 rounded-2xl bg-[#f7f8fc] p-5"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-violet-700 shadow-sm"><Icon className="h-5 w-5" /></div><div><div className="text-[10px] font-bold tracking-[.18em] text-violet-600">STEP {step}</div><h3 className="mt-1 font-bold text-slate-900">{bn ? titleBn : title}</h3><p className="mt-2 text-xs leading-5 text-slate-600">{bn ? bodyBn : body}</p></div></div>)}</div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-20">
        <div className="overflow-hidden rounded-[1.8rem] bg-gradient-to-br from-[#21143e] via-[#352064] to-[#4b3184] px-6 py-10 text-white shadow-xl shadow-violet-900/10 sm:px-10 sm:py-12 lg:flex lg:items-center lg:justify-between">
          <div className="max-w-2xl"><div className="inline-flex items-center gap-2 text-xs font-semibold tracking-[.15em] text-violet-200"><ShieldCheck className="h-4 w-4" /> {bn ? 'নিরাপদ পরিচয় যাচাই' : 'SECURE CREDENTIAL VERIFICATION'}</div><h2 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">{bn ? 'প্রেস আইডির সত্যতা যাচাই করুন' : 'Verify a press credential with confidence'}</h2><p className="mt-3 text-sm leading-6 text-violet-100/80">{bn ? 'রিপোর্টার আইডি নম্বর লিখুন অথবা কার্ডের QR কোড স্ক্যান করে সর্বশেষ অবস্থা দেখুন।' : 'Enter a reporter ID or scan the card QR code to check its current status from the official record.'}</p></div>
          <Link to="/verify" className="mt-7 inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-3.5 text-sm font-bold text-violet-900 transition hover:bg-violet-50 lg:mt-0"><QrCode className="h-4 w-4" />{bn ? 'আইডি যাচাই করুন' : 'Verify ID now'}<ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>
    </div>
  );
}
