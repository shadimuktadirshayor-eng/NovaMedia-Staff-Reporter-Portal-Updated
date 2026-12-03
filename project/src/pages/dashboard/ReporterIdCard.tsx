import { useEffect, useMemo, useState } from 'react';
import { Download, Image as ImageIcon, FileDown } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { Alert } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import {
  downloadIdCardPng,
  downloadQrPng,
  downloadQrSvg,
  makeQrDataUrl,
  generateIdCardPdf,
} from '@/lib/idcard';

function CardPreview({
  data,
  qrUrl,
  face,
  lang,
}: {
  data: {
    fullName: string;
    reporterId: string;
    designation: string;
    organization: string;
    district: string;
    photoUrl: string | null;
  };
  qrUrl: string | null;
  face: 'front' | 'back';
  lang: 'bn' | 'en';
}) {
  return (
    <div className="w-full max-w-[430px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-md">
      <div className="bg-navy-900 px-5 py-3">
        <p className="font-serif text-lg font-bold text-white">
          {face === 'front' ? data.organization.toUpperCase() : lang === 'bn' ? 'প্রেস পরিচয়পত্র' : 'PRESS IDENTITY CARD'}
        </p>
      </div>
      <div className="h-1 bg-brand-600" />
      {face === 'front' ? (
        <div className="flex gap-4 p-5">
          {data.photoUrl ? (
            <img
              src={data.photoUrl}
              alt={data.fullName}
              className="h-32 w-26 rounded border-2 border-navy-800 object-cover"
              style={{ width: 104 }}
            />
          ) : (
            <div className="flex h-32 items-center justify-center rounded border-2 border-navy-800 bg-slate-100 font-serif text-3xl text-slate-400" style={{ width: 104 }}>
              {data.fullName.charAt(0)}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-bold text-slate-900">
              {data.fullName}
            </p>
            <p className="text-sm text-slate-500">{data.designation}</p>
            <p className="mt-1 font-mono text-sm font-bold text-navy-800">
              {data.reporterId}
            </p>
            <p className="text-xs text-slate-500">{lang === 'bn' ? 'জেলা' : 'District'}: {data.district || '—'}</p>
            {qrUrl && <img src={qrUrl} alt="QR" className="mt-2 h-20 w-20" />}
          </div>
        </div>
      ) : (
        <div className="p-5 text-sm leading-6 text-slate-700">
          <p>
            <strong>{data.fullName}</strong> ({data.reporterId}) {lang === 'bn' ? `${data.organization}-এর অনুমোদিত রিপোর্টার।` : `is an accredited reporter of ${data.organization}.`}
          </p>
          <p className="mt-2 text-slate-500">
            {lang === 'bn' ? 'কার্ডটি পাওয়া গেলে ফেরত দিন। QR স্ক্যান করে অথবা রিপোর্টার আইডি দিয়ে পরিচয়পত্রের বৈধতা যাচাই করুন।' : 'If found, please return this card. Verify its validity by scanning the QR code or entering the Reporter ID on the verification page.'}
          </p>
          <p className="mt-3 rounded bg-brand-600 py-1.5 text-center text-xs font-bold text-white">
            {lang === 'bn' ? 'যাচাইকৃত প্রেস পরিচয়পত্র · হস্তান্তরযোগ্য নয়' : 'VERIFIED PRESS CREDENTIAL · NON-TRANSFERABLE'}
          </p>
        </div>
      )}
    </div>
  );
}

export function ReporterIdCard() {
  const { lang } = useI18n();
  const label = (en: string, bn: string) => lang === 'bn' ? bn : en;
  const { profile } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const verificationUrl = useMemo(() => {
    const base = window.location.origin;
    return profile?.qr_token ? `${base}/verify/${profile.qr_token}` : '';
  }, [profile]);

  const [qrUrl, setQrUrl] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    if (verificationUrl) {
      makeQrDataUrl(verificationUrl)
        .then((url) => { if (active) setQrUrl(url); })
        .catch(() => { if (active) setQrUrl(null); });
    } else {
      setQrUrl(null);
    }
    return () => { active = false; };
  }, [verificationUrl]);

  if (!profile) return null;

  const approved = profile.status === 'approved' && profile.reporter_id;

  if (!approved) {
    return (
      <div className="max-w-2xl">
        <h1 className="font-serif text-2xl font-bold text-navy-900">
          {label('Press ID & QR', 'প্রেস আইডি ও QR')}
        </h1>
        <div className="mt-4">
          <Alert kind="info">
            {label('Your press ID card and verification QR code are generated once an administrator approves your application and assigns your permanent Reporter ID. Current status:', 'অ্যাডমিন আপনার আবেদন অনুমোদন করে স্থায়ী রিপোর্টার আইডি দিলে প্রেস কার্ড ও QR তৈরি হবে। বর্তমান অবস্থা:')} <strong>{profile.status}</strong>.
          </Alert>
        </div>
      </div>
    );
  }

  const cardData = {
    fullName: profile.full_name,
    reporterId: profile.reporter_id!,
    designation: profile.designation,
    organization: profile.organization,
    district: profile.district,
    photoUrl: profile.photo_url,
    verificationUrl,
    lang,
  };

  async function run(fn: () => Promise<void>) {
    setError(null);
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Download failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-3xl">
      <h1 className="font-serif text-2xl font-bold text-navy-900">
        {label('Press ID & QR Code', 'প্রেস আইডি ও QR কোড')}
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        {label('Anyone who scans your QR code lands on the public verification page, which always shows your live status — including if your account is suspended later.', 'আপনার QR স্ক্যান করলে পাবলিক যাচাই পেজে বর্তমান স্ট্যাটাস দেখা যাবে—পরবর্তীতে অ্যাকাউন্ট স্থগিত হলেও।')}
      </p>

      {error && (
        <div className="mt-4">
          <Alert kind="error">{error}</Alert>
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-8">
        <CardPreview data={cardData} qrUrl={qrUrl} face="front" lang={lang} />
        <CardPreview data={cardData} qrUrl={qrUrl} face="back" lang={lang} />
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <button
          disabled={busy}
          onClick={() => run(() => generateIdCardPdf(cardData))}
          className="inline-flex items-center gap-2 rounded-lg bg-navy-800 px-5 py-2.5 font-semibold text-white hover:bg-navy-700 disabled:opacity-60"
        >
          <FileDown className="h-4 w-4" /> {label('Download ID card (PDF)', 'আইডি কার্ড ডাউনলোড (PDF)')}
        </button>
        <button
          disabled={busy}
          onClick={() => run(() => downloadIdCardPng(cardData))}
          className="inline-flex items-center gap-2 rounded-lg border border-navy-800 px-5 py-2.5 font-semibold text-navy-800 hover:bg-navy-50 disabled:opacity-60"
        >
          <ImageIcon className="h-4 w-4" /> {label('Card front (PNG)', 'কার্ডের সামনে (PNG)')}
        </button>
        <button
          disabled={busy}
          onClick={() =>
            run(() => downloadQrPng(verificationUrl, `qr-${cardData.reporterId}.png`))
          }
          className="inline-flex items-center gap-2 rounded-lg border border-navy-800 px-5 py-2.5 font-semibold text-navy-800 hover:bg-navy-50 disabled:opacity-60"
        >
          <Download className="h-4 w-4" /> {label('QR (PNG)', 'QR (PNG)')}
        </button>
        <button
          disabled={busy}
          onClick={() =>
            run(() => downloadQrSvg(verificationUrl, `qr-${cardData.reporterId}.svg`))
          }
          className="inline-flex items-center gap-2 rounded-lg border border-navy-800 px-5 py-2.5 font-semibold text-navy-800 hover:bg-navy-50 disabled:opacity-60"
        >
          <Download className="h-4 w-4" /> {label('QR (SVG)', 'QR (SVG)')}
        </button>
      </div>

      <p className="mt-4 break-all rounded-lg bg-slate-50 p-3 font-mono text-xs text-slate-500">
        {verificationUrl}
      </p>
    </div>
  );
}
