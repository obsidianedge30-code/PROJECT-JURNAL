import { extractPdfMetadataAndText } from '../../lib/pdfClient';
import type { ExamAnswerKeyItem, ExamScoringMode } from '../../types/pai';

export function extractMcqLetterClient(rawVal: string): string | null {
  const trimmed = rawVal.trim();
  if (!trimmed) return null;
  const direct = trimmed.match(/^\(?([A-Ea-e])\)?[\s.):\-/]?$/);
  if (direct) return direct[1].toUpperCase();
  const prefixed = trimmed.match(/^(?:pilihan|opsi|jawaban)?\s*\(?([A-Ea-e])\)?(?:[.)\-:\s]|$)/i);
  if (prefixed) {
    const candidate = prefixed[1].toUpperCase();
    if (trimmed.length === 1 || /^[\s(]*[A-Ea-e][).:\-\s]/.test(trimmed)) {
      return candidate;
    }
  }
  return null;
}

export function parseClientAnswerKeyText(rawText: string): ExamAnswerKeyItem[] {
  const map = new Map<number, ExamAnswerKeyItem>();
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const lines = normalized.split(/\n+/);
  const multiPerLineRegex = /(?:^|[\s,;|])(\d{1,3})\s*[.):\-=]?\s*([A-Ea-e])(?=$|[\s,;|.])/g;

  for (const line of lines) {
    const cleanLine = line.trim();
    if (!cleanLine) continue;

    const matches = Array.from(cleanLine.matchAll(multiPerLineRegex));
    if (matches.length >= 2) {
      for (const m of matches) {
        const num = Number(m[1]);
        if (num >= 1 && num <= 200) {
          map.set(num, {
            number: num,
            answer: m[2].toUpperCase(),
            questionType: 'pg',
          });
        }
      }
      continue;
    }

    const singleLineMatch = cleanLine.match(/^(\d{1,3})\s*[.):\-=]\s*(.+)$/);
    if (singleLineMatch) {
      const num = Number(singleLineMatch[1]);
      const ans = singleLineMatch[2].trim().slice(0, 160);
      if (num >= 1 && num <= 200 && ans) {
        const letter = extractMcqLetterClient(ans);
        map.set(num, {
          number: num,
          answer: letter && ans.length <= 4 ? letter : ans,
          questionType: letter ? 'pg' : ans.length > 35 ? 'uraian' : 'isian',
        });
      }
      continue;
    }

    if (matches.length === 1) {
      const num = Number(matches[0][1]);
      if (num >= 1 && num <= 200) {
        map.set(num, {
          number: num,
          answer: matches[0][2].toUpperCase(),
          questionType: 'pg',
        });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => a.number - b.number);
}

export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca file yang dipilih.'));
    reader.readAsDataURL(file);
  });
}

export interface PreparedExamFilePayload {
  kind: 'image' | 'pdf' | 'document';
  fileName: string;
  fileSizeBytes: number;
  previewDataUrl: string;
  mimeType: string;
  dataBase64: string;
  extractedTextFallback: string;
  extractedPageImages: Array<{ pageNum: number; base64Jpeg: string }>;
  pageCount?: number;
}

export async function prepareExamImageFromBlob(
  blob: Blob,
  maxDim = 1800,
  quality = 0.88
): Promise<{ dataUrl: string; base64: string; mimeType: 'image/jpeg' }> {
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Browser tidak dapat menampilkan format gambar ini secara langsung.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser tidak mendukung pemrosesan gambar.');
    }
    // Isi latar putih agar PNG/WEBP/GIF transparan tetap terbaca jelas setelah menjadi JPEG
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outMime = 'image/jpeg' as const;
    const dataUrl = canvas.toDataURL(outMime, quality);
    const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, '');
    return { dataUrl, base64, mimeType: outMime };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function decodeTiffFileToJpeg(
  file: File,
  maxDim = 1800,
  quality = 0.88
): Promise<{ dataUrl: string; base64: string; mimeType: 'image/jpeg' }> {
  const utifMod = await import('utif');
  const UTIF = (utifMod.default || utifMod) as {
    decode: (buf: ArrayBuffer) => Array<{ width: number; height: number }>;
    decodeImage: (buf: ArrayBuffer, ifd: { width: number; height: number }) => void;
    toRGBA8: (ifd: { width: number; height: number }) => Uint8Array;
  };

  const buffer = await file.arrayBuffer();
  const ifds = UTIF.decode(buffer);
  if (!ifds || ifds.length === 0) {
    throw new Error('File TIFF tidak memiliki gambar yang dapat dibaca.');
  }
  const firstPage = ifds[0];
  UTIF.decodeImage(buffer, firstPage);
  const rgba = UTIF.toRGBA8(firstPage);

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = firstPage.width;
  srcCanvas.height = firstPage.height;
  const srcCtx = srcCanvas.getContext('2d');
  if (!srcCtx) throw new Error('Browser tidak mendukung pemrosesan gambar TIFF.');

  const imgData = srcCtx.createImageData(firstPage.width, firstPage.height);
  imgData.data.set(rgba);
  srcCtx.putImageData(imgData, 0, 0);

  const scale = Math.min(1, maxDim / Math.max(firstPage.width || 1, firstPage.height || 1));
  const targetW = Math.max(1, Math.round(firstPage.width * scale));
  const targetH = Math.max(1, Math.round(firstPage.height * scale));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = targetW;
  outCanvas.height = targetH;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) throw new Error('Browser tidak mendukung pemrosesan gambar.');

  outCtx.fillStyle = '#ffffff';
  outCtx.fillRect(0, 0, targetW, targetH);
  outCtx.drawImage(srcCanvas, 0, 0, targetW, targetH);

  const dataUrl = outCanvas.toDataURL('image/jpeg', quality);
  return {
    dataUrl,
    base64: dataUrl.replace(/^data:image\/jpeg;base64,/, ''),
    mimeType: 'image/jpeg',
  };
}

export async function prepareUniversalExamFile(file: File): Promise<PreparedExamFilePayload> {
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('Ukuran file maksimal 20 MB.');
  }

  const lowerName = file.name.toLowerCase();
  const lowerMime = (file.type || '').toLowerCase();

  const isPdf = lowerMime === 'application/pdf' || lowerName.endsWith('.pdf');
  if (isPdf) {
    const pdfSummary = await extractPdfMetadataAndText(file, 45000, 8);
    const firstThumb = pdfSummary.pageImages[0]?.base64Jpeg
      ? `data:image/jpeg;base64,${pdfSummary.pageImages[0].base64Jpeg}`
      : '';
    return {
      kind: 'pdf',
      fileName: file.name,
      fileSizeBytes: file.size,
      previewDataUrl: firstThumb,
      mimeType: 'application/pdf',
      dataBase64: file.size <= 10 * 1024 * 1024 ? await fileToBase64(file) : '',
      extractedTextFallback: pdfSummary.extractedText,
      extractedPageImages: pdfSummary.pageImages,
      pageCount: pdfSummary.numPages,
    };
  }

  const isOfficeOrText =
    /\.(docx|xlsx|xlsm|pptx|txt|csv|tsv|md|html|htm)$/i.test(lowerName) ||
    lowerMime.includes('wordprocessingml') ||
    lowerMime.includes('spreadsheetml') ||
    lowerMime.includes('presentationml') ||
    lowerMime.startsWith('text/');

  if (isOfficeOrText) {
    if (file.size > 14 * 1024 * 1024) {
      throw new Error('Ukuran dokumen teks/Office maksimal 14 MB.');
    }
    return {
      kind: 'document',
      fileName: file.name,
      fileSizeBytes: file.size,
      previewDataUrl: '',
      mimeType: file.type || 'application/octet-stream',
      dataBase64: await fileToBase64(file),
      extractedTextFallback: '',
      extractedPageImages: [],
    };
  }

  const isHeic =
    lowerMime.includes('heic') ||
    lowerMime.includes('heif') ||
    /\.(heic|heif)$/i.test(lowerName);

  if (isHeic) {
    try {
      const nativeDecoded = await prepareExamImageFromBlob(file);
      return {
        kind: 'image',
        fileName: file.name,
        fileSizeBytes: file.size,
        previewDataUrl: nativeDecoded.dataUrl,
        mimeType: nativeDecoded.mimeType,
        dataBase64: nativeDecoded.base64,
        extractedTextFallback: '',
        extractedPageImages: [],
      };
    } catch {
      try {
        const heic2any = (await import('heic2any')).default;
        const converted = await heic2any({
          blob: file,
          toType: 'image/jpeg',
          quality: 0.9,
        });
        const jpegBlob = Array.isArray(converted) ? converted[0] : converted;
        const prepared = await prepareExamImageFromBlob(jpegBlob);
        return {
          kind: 'image',
          fileName: file.name,
          fileSizeBytes: file.size,
          previewDataUrl: prepared.dataUrl,
          mimeType: prepared.mimeType,
          dataBase64: prepared.base64,
          extractedTextFallback: '',
          extractedPageImages: [],
        };
      } catch {
        // Fallback: kirim raw HEIC/HEIF ke server untuk dikonversi dengan heic-convert / Gemini native HEIC
        if (file.size > 14 * 1024 * 1024) {
          throw new Error('Ukuran file HEIC maksimal 14 MB.');
        }
        return {
          kind: 'image',
          fileName: file.name,
          fileSizeBytes: file.size,
          previewDataUrl: '',
          mimeType: lowerName.endsWith('.heif') ? 'image/heif' : 'image/heic',
          dataBase64: await fileToBase64(file),
          extractedTextFallback: '',
          extractedPageImages: [],
        };
      }
    }
  }

  const isTiff = lowerMime.includes('tiff') || /\.(tif|tiff)$/i.test(lowerName);
  if (isTiff) {
    try {
      const nativeDecoded = await prepareExamImageFromBlob(file);
      return {
        kind: 'image',
        fileName: file.name,
        fileSizeBytes: file.size,
        previewDataUrl: nativeDecoded.dataUrl,
        mimeType: nativeDecoded.mimeType,
        dataBase64: nativeDecoded.base64,
        extractedTextFallback: '',
        extractedPageImages: [],
      };
    } catch {
      const tiffDecoded = await decodeTiffFileToJpeg(file);
      return {
        kind: 'image',
        fileName: file.name,
        fileSizeBytes: file.size,
        previewDataUrl: tiffDecoded.dataUrl,
        mimeType: tiffDecoded.mimeType,
        dataBase64: tiffDecoded.base64,
        extractedTextFallback: '',
        extractedPageImages: [],
      };
    }
  }

  // Gambar standar (JPG, PNG, WEBP, AVIF, BMP, GIF, JFIF, SVG) atau file foto tak dikenal
  try {
    const decoded = await prepareExamImageFromBlob(file);
    return {
      kind: 'image',
      fileName: file.name,
      fileSizeBytes: file.size,
      previewDataUrl: decoded.dataUrl,
      mimeType: decoded.mimeType,
      dataBase64: decoded.base64,
      extractedTextFallback: '',
      extractedPageImages: [],
    };
  } catch {
    if (file.size > 14 * 1024 * 1024) {
      throw new Error('Ukuran file maksimal 14 MB.');
    }
    return {
      kind: 'image',
      fileName: file.name,
      fileSizeBytes: file.size,
      previewDataUrl: '',
      mimeType: file.type || 'application/octet-stream',
      dataBase64: await fileToBase64(file),
      extractedTextFallback: '',
      extractedPageImages: [],
    };
  }
}

export function computeExamScore(
  correctCount: number,
  totalQuestions: number,
  scoringMode: ExamScoringMode,
  pointsPerCorrect: number
): number {
  const safeTotal = Math.max(1, totalQuestions);
  const safeCorrect = Math.max(0, correctCount);
  if (scoringMode === 'per_question') {
    return Math.min(100, Math.round(safeCorrect * pointsPerCorrect * 10) / 10);
  }
  return Math.min(100, Math.round((safeCorrect / safeTotal) * 1000) / 10);
}
