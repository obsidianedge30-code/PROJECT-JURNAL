import fs from 'node:fs';
import path from 'node:path';
import type { DetectedFileKind } from './document.ts';
import { resolveSafeTextbookPath } from './contentCore.ts';

export interface StoredTextbookMeta {
  fileName: string;
  mimeType: string;
  fileKind: DetectedFileKind;
  extractedText?: string;
}

export const readTextbookMeta = (uid: string, bookId: string): StoredTextbookMeta | null => {
  const metaPath = resolveSafeTextbookPath(uid, bookId, '.meta.json');
  if (!metaPath || !fs.existsSync(metaPath)) return null;
  try {
    return JSON.parse(fs.readFileSync(metaPath, 'utf8')) as StoredTextbookMeta;
  } catch {
    return null;
  }
};

export const writeTextbookMeta = (uid: string, bookId: string, meta: StoredTextbookMeta): void => {
  const metaPath = resolveSafeTextbookPath(uid, bookId, '.meta.json');
  if (!metaPath) return;
  fs.mkdirSync(path.dirname(metaPath), { recursive: true });
  fs.writeFileSync(metaPath, JSON.stringify(meta));
};

export const resolveExistingTextbookFile = (
  uid: string,
  bookId: string
): { filePath: string; isLegacyPdf: boolean } | null => {
  const binPath = resolveSafeTextbookPath(uid, bookId, '.bin');
  if (binPath && fs.existsSync(binPath)) {
    return { filePath: binPath, isLegacyPdf: false };
  }
  const legacyPdfPath = resolveSafeTextbookPath(uid, bookId, '.pdf');
  if (legacyPdfPath && fs.existsSync(legacyPdfPath)) {
    return { filePath: legacyPdfPath, isLegacyPdf: true };
  }
  return null;
};

