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

export { extractPdfMetadataAndText } from './pdfClientExtract';
export type { ClientPdfSummary, PdfPageImage } from './pdfClientExtract';

export function parseStartPageFromRange(pageRange?: string): number | null {
  if (!pageRange) return null;
  const match = pageRange.match(/(\d{1,4})/);
  if (!match) return null;
  const page = Number(match[1]);
  return Number.isInteger(page) && page >= 1 ? page : null;
}
