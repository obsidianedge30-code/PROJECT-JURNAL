import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

let workerConfigured = false;

export function ensurePdfWorkerConfigured(): void {
  if (!workerConfigured) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
    workerConfigured = true;
  }
}

export async function openPdfDocumentFromBlob(blob: Blob): Promise<pdfjsLib.PDFDocumentProxy> {
  ensurePdfWorkerConfigured();
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  // Verifikasi header %PDF- dalam 1024 byte awal sesuai spesifikasi PDF
  const headerSlice = bytes.subarray(0, Math.min(1024, bytes.length));
  const headerStr = String.fromCharCode(...headerSlice);
  if (!headerStr.includes('%PDF-')) {
    throw new Error('File yang dipilih bukan dokumen PDF yang valid.');
  }

  try {
    const task = pdfjsLib.getDocument({
      data: bytes,
      useSystemFonts: true,
      disableAutoFetch: false,
      disableStream: false,
    });
    return await task.promise;
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    const msg = err instanceof Error ? err.message : '';
    if (name === 'PasswordException' || msg.toLowerCase().includes('password')) {
      throw new Error(
        'File PDF ini terkunci kata sandi (password). Buka kunci sandi PDF terlebih dahulu lalu unggah ulang.'
      );
    }
    throw new Error(
      'File PDF tidak dapat dibaca atau strukturnya rusak. Pastikan file PDF utuh dan tidak korup.'
    );
  }
}

export async function closePdfDocument(doc: pdfjsLib.PDFDocumentProxy | null): Promise<void> {
  if (!doc) return;
  try {
    await doc.cleanup();
  } catch {
    // Abaikan error pembersihan dokumen PDF
  }
}

export interface PdfPageImage {
  pageNum: number;
  base64Jpeg: string;
}

export interface ClientPdfSummary {
  numPages: number;
  outlineTitles: string[];
  extractedText: string;
  isLikelyScanned: boolean;
  pageImages: PdfPageImage[];
}

async function renderSelectedPagesToJpeg(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  pageNumbers: number[],
  maxWidth = 1080,
  quality = 0.8
): Promise<PdfPageImage[]> {
  if (typeof document === 'undefined') return [];
  const results: PdfPageImage[] = [];

  for (const pageNum of pageNumbers) {
    if (pageNum < 1 || pageNum > pdfDoc.numPages) continue;
    try {
      const page = await pdfDoc.getPage(pageNum);
      const baseViewport = page.getViewport({ scale: 1 });
      const scale = Math.min(1.8, Math.max(0.5, maxWidth / Math.max(1, baseViewport.width)));
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx >= 0) {
        results.push({
          pageNum,
          base64Jpeg: dataUrl.slice(commaIdx + 1),
        });
      }
      canvas.width = 0;
      canvas.height = 0;
    } catch {
      // Lewati halaman yang gagal dirender
    }
  }

  return results;
}

export async function extractPdfMetadataAndText(
  blob: Blob,
  maxChars = 150000,
  maxScanImages = 16
): Promise<ClientPdfSummary> {
  const pdfDoc = await openPdfDocumentFromBlob(blob);
  try {
    const numPages = pdfDoc.numPages;
    const outlineTitles: string[] = [];

    try {
      const outline = await pdfDoc.getOutline();
      const collectOutline = (
        items: Awaited<ReturnType<pdfjsLib.PDFDocumentProxy['getOutline']>>,
        depth = 0
      ) => {
        if (!items || outlineTitles.length >= 160) return;
        for (const item of items) {
          const title = (item.title || '').replace(/\s+/g, ' ').trim();
          if (title) {
            outlineTitles.push(`${'  '.repeat(Math.min(depth, 3))}${title}`);
          }
          if (item.items && item.items.length > 0) {
            collectOutline(item.items, depth + 1);
          }
          if (outlineTitles.length >= 160) break;
        }
      };
      collectOutline(outline);
    } catch {
      // Abaikan jika PDF tidak memiliki outline/bookmark
    }

    // Baca seluruh teks dari halaman 1 s.d. maks 320 halaman secara cepat untuk mencari Daftar Isi, Bab, KD, dan IPK
    const scanLimit = Math.min(numPages, 320);
    const pageTexts: { pageNum: number; text: string; priority: boolean }[] = [];
    let totalRawTextChars = 0;

    for (let pageNum = 1; pageNum <= scanLimit; pageNum += 1) {
      try {
        const page = await pdfDoc.getPage(pageNum);
        const content = await page.getTextContent();
        const pageText = content.items
          .map((it) => ('str' in it ? it.str : ''))
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();

        if (pageText) {
          totalRawTextChars += pageText.length;
          const isFrontMatter = pageNum <= 25;
          const isImportantHeading =
            /\b(daftar isi|bab\s+[ivxlcdm0-9]+|pelajaran\s+\d+|unit\s+\d+|kompetensi dasar|capaian pembelajaran|tujuan pembelajaran|indikator|peta konsep|semester\s+(ganjil|genap|1|2)|rangkuman)\b/i.test(
              pageText
            );
          pageTexts.push({
            pageNum,
            text: pageText,
            priority: isFrontMatter || isImportantHeading,
          });
        }
      } catch {
        // Lewati halaman yang gagal diekstrak teksnya
      }
    }

    // Susun teks prioritas terlebih dahulu (sampul, daftar isi, awal bab, KD/IPK) lalu lengkapi halaman lain
    const orderedChunks: string[] = [];
    let accumulated = 0;

    for (const item of pageTexts) {
      if (!item.priority) continue;
      if (accumulated >= maxChars) break;
      const entry = `[Hal. ${item.pageNum}] ${item.text.slice(0, 2600)}`;
      orderedChunks.push(entry);
      accumulated += entry.length + 1;
    }

    if (accumulated < maxChars) {
      for (const item of pageTexts) {
        if (item.priority) continue;
        if (accumulated >= maxChars) break;
        const entry = `[Hal. ${item.pageNum}] ${item.text.slice(0, 1600)}`;
        orderedChunks.push(entry);
        accumulated += entry.length + 1;
      }
    }

    const avgCharsPerPage = scanLimit > 0 ? totalRawTextChars / scanLimit : 0;
    const isLikelyScanned = totalRawTextChars < 500 || avgCharsPerPage < 45;

    let pageImages: PdfPageImage[] = [];
    if (isLikelyScanned && maxScanImages > 0) {
      const targetPages = new Set<number>();
      const headPages = Math.min(numPages, Math.min(10, maxScanImages));
      for (let p = 1; p <= headPages; p += 1) {
        targetPages.add(p);
      }
      if (numPages > headPages && targetPages.size < maxScanImages) {
        const remaining = maxScanImages - targetPages.size;
        const step = Math.max(1, Math.floor((numPages - headPages) / remaining));
        for (let p = headPages + 1; p <= numPages && targetPages.size < maxScanImages; p += step) {
          targetPages.add(p);
        }
      }
      pageImages = await renderSelectedPagesToJpeg(
        pdfDoc,
        Array.from(targetPages).sort((a, b) => a - b)
      );
    }

    return {
      numPages,
      outlineTitles,
      extractedText: orderedChunks.join('\n').slice(0, maxChars),
      isLikelyScanned,
      pageImages,
    };
  } finally {
    await closePdfDocument(pdfDoc);
  }
}

export function parseStartPageFromRange(pageRange?: string): number | null {
  if (!pageRange) return null;
  const match = pageRange.match(/(\d{1,4})/);
  if (!match) return null;
  const page = Number(match[1]);
  return Number.isInteger(page) && page >= 1 ? page : null;
}
