import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';

export interface IdCardData {
  fullName: string;
  reporterId: string;
  designation: string;
  organization: string;
  district: string;
  photoUrl: string | null;
  verificationUrl: string;
  lang?: 'bn' | 'en';
}

async function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image failed to load'));
    img.src = url;
  });
}

/** Generates the QR code PNG data URL for a verification URL. */
export async function makeQrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    errorCorrectionLevel: 'H',
    margin: 1,
    width: 480,
    color: { dark: '#0f172a', light: '#ffffff' },
  });
}

/** Draws both card faces onto a canvas; returns a PNG data URL. */
async function renderCard(
  data: IdCardData,
  qrDataUrl: string,
  face: 'front' | 'back'
): Promise<HTMLCanvasElement> {
  await document.fonts.ready;
  const W = 1012; // 3.375in x 300dpi
  const H = 638;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const navy = '#0f2545';
  const accent = '#b8860b';

  // Background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = navy;
  ctx.fillRect(0, 0, W, 130);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 130, W, 6);

  ctx.fillStyle = '#ffffff';
  ctx.font = data.lang === 'bn' ? 'bold 44px "Noto Sans Bengali", "Noto Sans", sans-serif' : 'bold 44px Georgia, serif';
  ctx.textBaseline = 'middle';
  if (face === 'front') {
    ctx.fillText(data.organization.toUpperCase(), 40, 65);
  } else {
    ctx.fillText(data.lang === 'bn' ? 'প্রেস পরিচয়পত্র' : 'PRESS IDENTITY CARD', 40, 65);
  }

  if (face === 'front') {
    // Photo
    const px = 40;
    const py = 180;
    const pw = 300;
    const ph = 360;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(px, py, pw, ph);
    if (data.photoUrl) {
      try {
        const img = await loadImage(data.photoUrl);
        ctx.save();
        ctx.beginPath();
        ctx.rect(px, py, pw, ph);
        ctx.clip();
        const scale = Math.max(pw / img.width, ph / img.height);
        const iw = img.width * scale;
        const ih = img.height * scale;
        ctx.drawImage(img, px + (pw - iw) / 2, py + (ph - ih) / 2, iw, ih);
        ctx.restore();
      } catch {
        /* placeholder stays */
      }
    }
    ctx.strokeStyle = navy;
    ctx.lineWidth = 3;
    ctx.strokeRect(px, py, pw, ph);

    // Details
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 40px "Noto Sans Bengali", "Noto Sans", Arial, sans-serif';
    ctx.fillText(data.fullName, 380, 230, 350);
    ctx.font = '28px "Noto Sans Bengali", "Noto Sans", Arial, sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText(data.designation, 380, 280);
    ctx.fillStyle = navy;
    ctx.font = 'bold 30px monospace';
    ctx.fillText(data.reporterId, 380, 330);
    ctx.font = '26px "Noto Sans Bengali", "Noto Sans", Arial, sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText(data.lang === 'bn' ? `জেলা: ${data.district || '—'}` : `District: ${data.district || '—'}`, 380, 380);

    // QR
    try {
      const qr = await loadImage(qrDataUrl);
      ctx.drawImage(qr, 760, 400, 190, 190);
    } catch {
      /* skip */
    }
    ctx.font = '18px Arial, sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.fillText(data.lang === 'bn' ? 'QR স্ক্যান করে পরিচয় যাচাই করুন' : 'Scan to verify this press pass', 380, 470);
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.font = '26px "Noto Sans Bengali", "Noto Sans", Arial, sans-serif';
    const lines = data.lang === 'bn' ? [
      `কার্ডধারী: ${data.fullName} (${data.reporterId})`,
      `প্রতিষ্ঠান: ${data.organization}`,
      `জেলা: ${data.district || '—'}`,
      '',
      'এই কার্ডধারী উল্লিখিত প্রতিষ্ঠানের অনুমোদিত',
      'রিপোর্টার হিসেবে দায়িত্বপ্রাপ্ত।',
      '',
      'কার্ডটি পাওয়া গেলে প্রতিষ্ঠানে ফেরত দিন।',
      'সামনের QR কোড স্ক্যান করে পরিচয় যাচাই করুন।',
      '',
      'প্রতিষ্ঠানের সম্পত্তি। হস্তান্তরযোগ্য নয়।',
    ] : [
      `Holder: ${data.fullName} (${data.reporterId})`,
      `Organization: ${data.organization}`,
      `District: ${data.district || '—'}`,
      '',
      'This card identifies the holder as an accredited',
      'reporter of the organization named above.',
      '',
      'If found, please return to the organization.',
      'Verify the ID by scanning the QR code on the front.',
      '',
      'Property of the organization. Non-transferable.',
    ];
    let y = 210;
    for (const line of lines) {
      ctx.fillText(line, 60, y);
      y += 38;
    }
    try {
      const qr = await loadImage(qrDataUrl);
      ctx.drawImage(qr, 760, 400, 190, 190);
    } catch {
      /* skip */
    }
    ctx.fillStyle = accent;
    ctx.fillRect(0, H - 50, W, 50);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText(data.lang === 'bn' ? 'যাচাইকৃত প্রেস পরিচয়পত্র' : 'VERIFIED PRESS CREDENTIAL', 60, H - 25);
  }

  return canvas;
}

/** Builds a print-ready PDF containing the front and back of the ID card. */
export async function generateIdCardPdf(data: IdCardData): Promise<void> {
  const qrDataUrl = await makeQrDataUrl(data.verificationUrl);
  const front = await renderCard(data, qrDataUrl, 'front');
  const back = await renderCard(data, qrDataUrl, 'back');

  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'in',
    format: [3.375, 2.125],
  });

  pdf.addImage(front.toDataURL('image/png'), 'PNG', 0, 0, 3.375, 2.125);
  pdf.addPage([3.375, 2.125], 'landscape');
  pdf.addImage(back.toDataURL('image/png'), 'PNG', 0, 0, 3.375, 2.125);

  pdf.save(`press-id-${data.reporterId}.pdf`);
}

/** Downloads the card front as a PNG image. */
export async function downloadIdCardPng(data: IdCardData): Promise<void> {
  const qrDataUrl = await makeQrDataUrl(data.verificationUrl);
  const front = await renderCard(data, qrDataUrl, 'front');
  const link = document.createElement('a');
  link.download = `press-id-${data.reporterId}.png`;
  link.href = front.toDataURL('image/png');
  link.click();
}

/** Downloads a QR code as PNG. */
export async function downloadQrPng(text: string, filename: string): Promise<void> {
  const url = await makeQrDataUrl(text);
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  link.click();
}

/** Downloads a QR code as SVG. */
export async function downloadQrSvg(text: string, filename: string): Promise<void> {
  const svg = await QRCode.toString(text, {
    type: 'svg',
    errorCorrectionLevel: 'H',
    margin: 1,
    color: { dark: '#0f172a', light: '#ffffff' },
  });
  const blob = new Blob([svg], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}
