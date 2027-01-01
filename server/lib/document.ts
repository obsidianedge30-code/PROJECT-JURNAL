import path from 'node:path';
import zlib from 'node:zlib';
import mammoth from 'mammoth';
import { MAX_TEXT_CHARS } from '../config.ts';
import { decodeXmlEntities, extractZipEntries } from './documentZip.ts';
import { extractTextFromPptx, extractTextFromXlsx } from './documentOffice.ts';

export { decodeXmlEntities, extractZipEntries };
export { extractTextFromPptx, extractTextFromXlsx };

export function stripHtmlTagsToText(html: string): string {
  return decodeXmlEntities(
    html
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
      .replace(/<\/(p|div|tr|li|h[1-6]|br)\s*>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(td|th)\s*>/gi, ' | ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export type DetectedFileKind = 'pdf' | 'image' | 'docx' | 'xlsx' | 'pptx' | 'text' | 'unsupported';

export function detectDocumentFormat(
  fileName: string,
  mimeType: string,
  headBuffer?: Buffer
): { kind: DetectedFileKind; normalizedMime: string; ext: string } {
  const lowerMime = (mimeType || '').trim().toLowerCase();
  const ext = path.extname(fileName || '').toLowerCase();

  if (lowerMime === 'application/pdf' || ext === '.pdf' || (headBuffer && hasPdfSignature(headBuffer))) {
    return { kind: 'pdf', normalizedMime: 'application/pdf', ext: ext || '.pdf' };
  }

  const hasHeicSignature = (buf?: Buffer): boolean => {
    if (!buf || buf.length < 12) return false;
    const boxType = buf.toString('ascii', 4, 8);
    if (boxType !== 'ftyp') return false;
    const brand = buf.toString('ascii', 8, 12).toLowerCase();
    return ['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1', 'heis', 'hevm', 'hevs'].includes(brand);
  };

  if (
    lowerMime === 'image/heic' ||
    lowerMime === 'image/heif' ||
    lowerMime === 'image/heic-sequence' ||
    lowerMime === 'image/heif-sequence' ||
    ext === '.heic' ||
    ext === '.heif' ||
    hasHeicSignature(headBuffer)
  ) {
    const isHeif = lowerMime.includes('heif') || ext === '.heif';
    return {
      kind: 'image',
      normalizedMime: isHeif ? 'image/heif' : 'image/heic',
      ext: ext || (isHeif ? '.heif' : '.heic'),
    };
  }

  const isJpegMagic = Boolean(
    headBuffer && headBuffer.length >= 3 && headBuffer[0] === 0xff && headBuffer[1] === 0xd8 && headBuffer[2] === 0xff
  );
  const isPngMagic = Boolean(
    headBuffer &&
      headBuffer.length >= 4 &&
      headBuffer[0] === 0x89 &&
      headBuffer[1] === 0x50 &&
      headBuffer[2] === 0x4e &&
      headBuffer[3] === 0x47
  );
  const isWebpMagic = Boolean(
    headBuffer &&
      headBuffer.length >= 12 &&
      headBuffer.toString('ascii', 0, 4) === 'RIFF' &&
      headBuffer.toString('ascii', 8, 12) === 'WEBP'
  );
  const isTiffMagic = Boolean(
    headBuffer &&
      headBuffer.length >= 4 &&
      ((headBuffer[0] === 0x49 && headBuffer[1] === 0x49 && headBuffer[2] === 0x2a && headBuffer[3] === 0x00) ||
        (headBuffer[0] === 0x4d && headBuffer[1] === 0x4d && headBuffer[2] === 0x00 && headBuffer[3] === 0x2a))
  );

  if (
    lowerMime.startsWith('image/') ||
    ext === '.png' ||
    ext === '.jpg' ||
    ext === '.jpeg' ||
    ext === '.jfif' ||
    ext === '.webp' ||
    ext === '.gif' ||
    ext === '.bmp' ||
    ext === '.avif' ||
    ext === '.tif' ||
    ext === '.tiff' ||
    isJpegMagic ||
    isPngMagic ||
    isWebpMagic ||
    isTiffMagic
  ) {
    const normalizedMime =
      lowerMime === 'image/jpg' ||
      lowerMime === 'image/jpeg' ||
      ext === '.jpg' ||
      ext === '.jpeg' ||
      ext === '.jfif' ||
      isJpegMagic
        ? 'image/jpeg'
        : lowerMime === 'image/webp' || ext === '.webp' || isWebpMagic
          ? 'image/webp'
          : lowerMime === 'image/tiff' || ext === '.tif' || ext === '.tiff' || isTiffMagic
            ? 'image/tiff'
            : lowerMime === 'image/avif' || ext === '.avif'
              ? 'image/avif'
              : lowerMime === 'image/gif' || ext === '.gif'
                ? 'image/gif'
                : lowerMime === 'image/bmp' || ext === '.bmp'
                  ? 'image/bmp'
                  : 'image/png';
    return { kind: 'image', normalizedMime, ext: ext || '.png' };
  }

  if (
    lowerMime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    ext === '.docx'
  ) {
    return {
      kind: 'docx',
      normalizedMime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ext: '.docx',
    };
  }

  if (
    lowerMime === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    lowerMime === 'application/vnd.ms-excel.sheet.macroenabled.12' ||
    ext === '.xlsx' ||
    ext === '.xlsm'
  ) {
    return {
      kind: 'xlsx',
      normalizedMime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ext: ext || '.xlsx',
    };
  }

  if (
    lowerMime === 'application/vnd.openxmlformats-officedocument.presentationml.presentation' ||
    ext === '.pptx'
  ) {
    return {
      kind: 'pptx',
      normalizedMime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      ext: '.pptx',
    };
  }

  if (
    lowerMime.startsWith('text/') ||
    ext === '.txt' ||
    ext === '.csv' ||
    ext === '.tsv' ||
    ext === '.md' ||
    ext === '.html' ||
    ext === '.htm'
  ) {
    const normalizedMime =
      ext === '.csv'
        ? 'text/csv'
        : ext === '.html' || ext === '.htm'
          ? 'text/html'
          : ext === '.md'
            ? 'text/markdown'
            : 'text/plain';
    return { kind: 'text', normalizedMime, ext: ext || '.txt' };
  }

  return { kind: 'unsupported', normalizedMime: lowerMime || 'application/octet-stream', ext };
}

export async function extractReadableTextByKind(
  buffer: Buffer,
  kind: DetectedFileKind,
  ext: string
): Promise<string> {
  if (kind === 'docx') {
    const extracted = await mammoth.extractRawText({ buffer });
    return extracted.value.trim().slice(0, MAX_TEXT_CHARS);
  }
  if (kind === 'xlsx') {
    return extractTextFromXlsx(buffer);
  }
  if (kind === 'pptx') {
    return extractTextFromPptx(buffer);
  }
  if (kind === 'text') {
    const raw = buffer.toString('utf8').trim();
    const text = ext === '.html' || ext === '.htm' ? stripHtmlTagsToText(raw) : raw;
    return text.slice(0, MAX_TEXT_CHARS);
  }
  return '';
}

export function hasPdfSignature(buffer: Buffer): boolean {
  if (buffer.length < 5) return false;
  return buffer.subarray(0, Math.min(1024, buffer.length)).includes('%PDF-');
}

