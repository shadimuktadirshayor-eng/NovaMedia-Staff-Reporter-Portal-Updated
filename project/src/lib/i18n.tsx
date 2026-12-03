import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

export type Lang = 'bn' | 'en';

const dict: Record<string, { bn: string; en: string }> = {
  // brand / nav
  'Reporter-Management': { bn: 'রিপোর্টার-ম্যানেজমেন্ট', en: 'Reporter-Management' },
  'Press accreditation system': { bn: 'প্রেস অ্যাক্রেডিটেশন সিস্টেম', en: 'Press accreditation system' },
  'Verify Press ID': { bn: 'প্রেস আইডি যাচাই', en: 'Verify Press ID' },
  'My Dashboard': { bn: 'আমার ড্যাশবোর্ড', en: 'My Dashboard' },
  'Sign in': { bn: 'সাইন ইন', en: 'Sign in' },
  'Sign out': { bn: 'সাইন আউট', en: 'Sign out' },
  'Apply now': { bn: 'আবেদন করুন', en: 'Apply now' },
  // landing
  'Register, get approved, and carry a verifiable press identity. One system for reporter applications, approvals, ID cards and public QR verification.':
    {
      bn: 'নিবন্ধন করুন, অনুমোদন পান এবং যাচাইযোগ্য প্রেস পরিচয় বহন করুন। রিপোর্টার আবেদন, অনুমোদন, আইডি কার্ড ও জনসমক্ষে কিউআর যাচাইয়ের একটি প্ল্যাটফর্ম।',
      en: 'Register, get approved, and carry a verifiable press identity. One system for reporter applications, approvals, ID cards and public QR verification.',
    },
  'Apply as a reporter': { bn: 'রিপোর্টার হিসেবে আবেদন', en: 'Apply as a reporter' },
  'Go to your dashboard': { bn: 'আপনার ড্যাশবোর্ডে যান', en: 'Go to your dashboard' },
  'Everything press accreditation needs': {
    bn: 'প্রেস অ্যাক্রেডিটেশনের সবকিছু এক জায়গায়',
    en: 'Everything press accreditation needs',
  },
  'How it works': { bn: 'কীভাবে কাজ করে', en: 'How it works' },
  Apply: { bn: 'আবেদন', en: 'Apply' },
  'Get approved': { bn: 'অনুমোদন', en: 'Get approved' },
  'Download your press card': { bn: 'প্রেস কার্ড ডাউনলোড', en: 'Download your press card' },
  'Start your application': { bn: 'আবেদন শুরু করুন', en: 'Start your application' },
  'Apply online': { bn: 'অনলাইনে আবেদন', en: 'Apply online' },
  'Admin approval': { bn: 'অ্যাডমিন অনুমোদন', en: 'Admin approval' },
  'Press ID card': { bn: 'প্রেস আইডি কার্ড', en: 'Press ID card' },
  'QR verification': { bn: 'কিউআর যাচাই', en: 'QR verification' },
  'Reporter portal': { bn: 'রিপোর্টার পোর্টাল', en: 'Reporter portal' },
  'Secure by design': { bn: 'নিরাপত্তায় দৃঢ়', en: 'Secure by design' },
  'Fill in the public application form with your photograph and details.': {
    bn: 'আপনার ছবি ও তথ্যসহ পাবলিক আবেদন ফর্ম পূরণ করুন।',
    en: 'Fill in the public application form with your photograph and details.',
  },
  'An administrator reviews your application and assigns your permanent Reporter ID.': {
    bn: 'অ্যাডমিনিস্ট্রেটর আপনার আবেদন পর্যালোচনা করে স্থায়ী রিপোর্টার আইডি প্রদান করেন।',
    en: 'An administrator reviews your application and assigns your permanent Reporter ID.',
  },
  'Print your ID card and share the QR-verified credential.': {
    bn: 'আপনার আইডি কার্ড প্রিন্ট করুন এবং কিউআর-যাচাইকৃত পরিচয়পত্র ব্যবহার করুন।',
    en: 'Print your ID card and share the QR-verified credential.',
  },
  // verify page
  'Verify a Press ID': { bn: 'প্রেস আইডি যাচাই করুন', en: 'Verify a Press ID' },
  'e.g. RPT-2026-0007': { bn: 'যেমন RPT-2026-0007', en: 'e.g. RPT-2026-0007' },
  Verify: { bn: 'যাচাই করুন', en: 'Verify' },
  'Credential not found': { bn: 'পরিচয়পত্র পাওয়া যায়নি', en: 'Credential not found' },
  'Verified — credential is valid': { bn: 'সক্রিয় — পরিচয়পত্র বৈধ', en: 'Verified — credential is valid' },
  'Invalid — credential is suspended': { bn: 'অবৈধ — পরিচয়পত্র স্থগিত', en: 'Invalid — credential is suspended' },
  'Invalid — credential is not active': { bn: 'অবৈধ — পরিচয়পত্র সক্রিয় নয়', en: 'Invalid — credential is not active' },
  Name: { bn: 'নাম', en: 'Name' },
  'Reporter ID': { bn: 'রিপোর্টার আইডি', en: 'Reporter ID' },
  Designation: { bn: 'পদবি', en: 'Designation' },
  Organization: { bn: 'প্রতিষ্ঠান', en: 'Organization' },
  District: { bn: 'জেলা', en: 'District' },
  Upazila: { bn: 'উপজেলা', en: 'Upazila' },
  Accredited: { bn: 'অ্যাক্রেডিটেড', en: 'Accredited' },
  'Valid until': { bn: 'বৈধতা', en: 'Valid until' },
  'Checking credential…': { bn: 'পরিচয়পত্র পরীক্ষা চলছে…', en: 'Checking credential…' },
  // statuses
  Active: { bn: 'সক্রিয়', en: 'ACTIVE' },
  approved: { bn: 'সক্রিয়', en: 'approved' },
  pending: { bn: 'অনুমোদনের অপেক্ষায়', en: 'pending' },
  temporarily_suspended: { bn: 'সাময়িকভাবে স্থগিত', en: 'temporarily suspended' },
  suspended: { bn: 'স্থায়ীভাবে স্থগিত', en: 'suspended' },
  expired: { bn: 'মেয়াদ উত্তীর্ণ', en: 'expired' },
  rejected: { bn: 'আবেদন বাতিল', en: 'rejected' },
  Status: { bn: 'অবস্থা', en: 'Status' },
  // dashboard
  Overview: { bn: 'সারসংক্ষেপ', en: 'Overview' },
  'My Profile': { bn: 'আমার প্রোফাইল', en: 'My Profile' },
  'Press ID & QR': { bn: 'প্রেস আইডি ও কিউআর', en: 'Press ID & QR' },
  Applications: { bn: 'আবেদনসমূহ', en: 'Applications' },
  'Staff & Reporters': { bn: 'স্টাফ ও রিপোর্টার', en: 'Staff & Reporters' },
  'Staff Invites': { bn: 'স্টাফ আমন্ত্রণ', en: 'Staff Invites' },
  'Audit Log': { bn: 'অডিট লগ', en: 'Audit Log' },
  'Admin Console': { bn: 'অ্যাডমিন কনসোল', en: 'Admin Console' },
  'Reporter Portal': { bn: 'রিপোর্টার পোর্টাল', en: 'Reporter Portal' },
  'View public site': { bn: 'পাবলিক সাইট দেখুন', en: 'View public site' },
  'Account status': { bn: 'অ্যাকাউন্ট অবস্থা', en: 'Account status' },
  'Application no.': { bn: 'আবেদন নম্বর', en: 'Application no.' },
  'My profile': { bn: 'আমার প্রোফাইল', en: 'My profile' },
  'Update your contact details and photograph.': {
    bn: 'আপনার যোগাযোগের তথ্য ও ছবি হালনাগাদ করুন।',
    en: 'Update your contact details and photograph.',
  },
  'Your printable ID card and verifiable QR code.': {
    bn: 'আপনার প্রিন্টযোগ্য আইডি কার্ড ও যাচাইযোগ্য কিউআর কোড।',
    en: 'Your printable ID card and verifiable QR code.',
  },
  'Verification page': { bn: 'যাচাই পৃষ্ঠা', en: 'Verification page' },
  'See what others see when they scan your QR code.': {
    bn: 'আপনার কিউআর কোড স্ক্যান করলে অন্যরা যা দেখে তা দেখুন।',
    en: 'See what others see when they scan your QR code.',
  },
  'Pending approval.': { bn: 'অনুমোদনের অপেক্ষায়।', en: 'Pending approval.' },
  'Account suspended.': { bn: 'অ্যাকাউন্ট স্থগিত।', en: 'Account suspended.' },
  'Application rejected.': { bn: 'আবেদন বাতিল।', en: 'Application rejected.' },
  // auth
  'Reporter Application': { bn: 'রিপোর্টার আবেদন', en: 'Reporter Application' },
  'Full name': { bn: 'পূর্ণ নাম', en: 'Full name' },
  Email: { bn: 'ইমেইল', en: 'Email' },
  Password: { bn: 'পাসওয়ার্ড', en: 'Password' },
  Phone: { bn: 'মোবাইল', en: 'Phone' },
  Address: { bn: 'ঠিকানা', en: 'Address' },
  Photograph: { bn: 'ছবি', en: 'Photograph' },
  Experience: { bn: 'অভিজ্ঞতা', en: 'Experience' },
  'Submit application': { bn: 'আবেদন জমা দিন', en: 'Submit application' },
  'Application received': { bn: 'আবেদন গৃহীত হয়েছে', en: 'Application received' },
  'Reporter Login': { bn: 'রিপোর্টার লগইন', en: 'Reporter Login' },
  'Track Application Status': { bn: 'আবেদনের অবস্থা দেখুন', en: 'Track Application Status' },
  'Check status': { bn: 'অবস্থা দেখুন', en: 'Check status' },
  'Saving…': { bn: 'সংরক্ষণ হচ্ছে…', en: 'Saving…' },
  'Save changes': { bn: 'পরিবর্তন সংরক্ষণ', en: 'Save changes' },
  'Profile saved.': { bn: 'প্রোফাইল সংরক্ষিত।', en: 'Profile saved.' },
  'ID card downloads': { bn: 'আইডি কার্ড ডাউনলোড', en: 'ID card downloads' },
  'Download ID card (PDF)': { bn: 'আইডি কার্ড ডাউনলোড (PDF)', en: 'Download ID card (PDF)' },
  'Card front (PNG)': { bn: 'কার্ডের সামনে (PNG)', en: 'Card front (PNG)' },
  'QR (PNG)': { bn: 'কিউআর (PNG)', en: 'QR (PNG)' },
  'QR (SVG)': { bn: 'কিউআর (SVG)', en: 'QR (SVG)' },
};

interface I18nState {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nState | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem('nm-lang');
    return saved === 'en' ? 'en' : 'bn';
  });

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem('nm-lang', l);
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const t = (key: string) => {
    const entry = dict[key];
    if (!entry) return key;
    return entry[lang];
  };

  return (
    <I18nContext.Provider value={{ lang, setLang, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nState {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}

/** Statuses shown publicly, always translated. */
export function statusLabel(status: string, lang: Lang): string {
  const map: Record<string, { bn: string; en: string }> = {
    approved: { bn: 'সক্রিয় / ACTIVE', en: 'ACTIVE' },
    temporarily_suspended: { bn: 'সাময়িকভাবে স্থগিত', en: 'Temporarily Suspended' },
    suspended: { bn: 'স্থায়ীভাবে স্থগিত / SUSPENDED', en: 'SUSPENDED' },
    expired: { bn: 'মেয়াদ উত্তীর্ণ', en: 'EXPIRED' },
    pending: { bn: 'অনুমোদনের অপেক্ষায়', en: 'PENDING' },
    rejected: { bn: 'আবেদন বাতিল', en: 'REJECTED' },
  };
  return map[status]?.[lang] ?? status;
}
