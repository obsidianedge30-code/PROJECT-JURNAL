import fs from 'node:fs';
import { detectDocumentFormat, extractReadableTextByKind } from './document.ts';
import { writeTextbookMeta } from './textbookMeta.ts';
import { buildTextbookPrompts } from './textbookPrompt.ts';

export interface PrepareTextbookAnalysisInputArgs {
  uid: string;
  bookId: string;
  filePath: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  subjectHint: string;
  gradeHint: string;
  numPages?: number;
  outlineTitles: string[];
  extractedTextFallback: string;
}

export async function prepareTextbookAnalysisInput(args: PrepareTextbookAnalysisInputArgs) {
  const {
    uid, bookId, filePath, fileName, mimeType, fileSizeBytes,
    subjectHint, gradeHint, numPages, outlineTitles, extractedTextFallback,
  } = args;

  const headFd = fs.openSync(filePath, 'r');
  const headBuf = Buffer.alloc(Math.min(1024, fileSizeBytes));
  fs.readSync(headFd, headBuf, 0, headBuf.length, 0);
  fs.closeSync(headFd);

  const detected = detectDocumentFormat(fileName, mimeType, headBuf);
  if (detected.kind === 'unsupported') {
    throw new Error(
      'Format file buku belum didukung. Gunakan PDF, gambar/foto (PNG/JPG/WEBP), Word (.docx), Excel (.xlsx), PowerPoint (.pptx), HTML, CSV, atau TXT.'
    );
  }

  let extractedOfficeOrText = '';
  if (detected.kind === 'docx' || detected.kind === 'xlsx' || detected.kind === 'pptx' || detected.kind === 'text') {
    const fullBuf = fs.readFileSync(filePath);
    extractedOfficeOrText = await extractReadableTextByKind(fullBuf, detected.kind, detected.ext);
    if (!extractedOfficeOrText.trim()) {
      throw new Error(
        `Dokumen "${fileName}" tidak memiliki teks yang dapat dibaca. Jika dokumen berisi gambar pindaian, unggah sebagai PDF atau gambar (JPG/PNG).`
      );
    }
    writeTextbookMeta(uid, bookId, {
      fileName,
      mimeType: detected.normalizedMime,
      fileKind: detected.kind,
      extractedText: extractedOfficeOrText,
    });
  } else {
    writeTextbookMeta(uid, bookId, {
      fileName,
      mimeType: detected.normalizedMime,
      fileKind: detected.kind,
      extractedText: extractedTextFallback || undefined,
    });
  }

  const { basePromptText, conciseRescuePrompt, isAlQuranOnly } = buildTextbookPrompts({
    fileName, subjectHint, gradeHint, outlineTitles, numPages,
  });

  return { detected, extractedOfficeOrText, basePromptText, conciseRescuePrompt, isAlQuranOnly };
}
