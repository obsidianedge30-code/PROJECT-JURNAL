import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import heicConvert from 'heic-convert';
import mammoth from 'mammoth';

dotenv.config();

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId?: string;
}

const configPath = path.resolve(import.meta.dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8')) as FirebaseAppletConfig;

const firebaseApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });

const PORT = Number(process.env.PORT) || 3000;
const MAX_UPLOAD_BYTES = 18 * 1024 * 1024; // 18 MB decoded untuk unggahan langsung Kaldik
const MAX_TEXTBOOK_BYTES = 45 * 1024 * 1024; // 45 MB untuk unggahan bertahap Buku Ajar
const MAX_UNCOMPRESSED_ZIP_ENTRY_BYTES = 30 * 1024 * 1024;
const MAX_TEXT_CHARS = 180000;

const KALDIK_CATEGORIES = [
  'Hari Efektif',
  'Hari Libur',
  'Ujian / Asesmen',
  'Kegiatan Sekolah',
  'Pembagian Rapor',
  'Libur Semester',
] as const;

type KaldikCategory = (typeof KALDIK_CATEGORIES)[number];

interface ParsedKaldikEvent {
  title: string;
  startDate: string;
  endDate: string;
  category: KaldikCategory;
  semester: 'Ganjil' | 'Genap';
  notes: string;
}

interface ParsedKaldikPayload {
  academicYear: string;
  sourceTitle: string;
  summary: string;
  events: ParsedKaldikEvent[];
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => String.fromCodePoint(parseInt(hex, 16)));
}

/**
 * Lightweight, dependency-free ZIP reader for `.xlsx` files to avoid third-party ReDoS/prototype-pollution packages.
 */
function extractZipEntries(buffer: Buffer): Map<string, Buffer> {
  const entries = new Map<string, Buffer>();
  // Find End of Central Directory (EOCD) signature 0x06054b50 from end
  let eocdOffset = -1;
  const minOffset = Math.max(0, buffer.length - 65558);
  for (let i = buffer.length - 22; i >= minOffset; i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error('Format file ZIP/XLSX tidak valid.');
  }

  const centralDirSize = buffer.readUInt32LE(eocdOffset + 12);
  const centralDirOffset = buffer.readUInt32LE(eocdOffset + 16);
  const centralDirEnd = centralDirOffset + centralDirSize;

  let cursor = centralDirOffset;
  let guard = 0;
  while (cursor < centralDirEnd && guard < 500) {
    guard += 1;
    if (buffer.readUInt32LE(cursor) !== 0x02014b50) break;

    const compressionMethod = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const uncompressedSize = buffer.readUInt32LE(cursor + 24);
    const fileNameLen = buffer.readUInt16LE(cursor + 28);
    const extraLen = buffer.readUInt16LE(cursor + 30);
    const commentLen = buffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = buffer.readUInt32LE(cursor + 42);

    const fileName = buffer.toString('utf8', cursor + 46, cursor + 46 + fileNameLen);
    cursor += 46 + fileNameLen + extraLen + commentLen;

    if (
      !fileName.endsWith('.xml') ||
      uncompressedSize > MAX_UNCOMPRESSED_ZIP_ENTRY_BYTES ||
      compressedSize > MAX_TEXTBOOK_BYTES
    ) {
      continue;
    }

    if (buffer.readUInt32LE(localHeaderOffset) !== 0x04034b50) continue;
    const localNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const compressedSlice = buffer.subarray(dataStart, dataStart + compressedSize);

    if (compressionMethod === 0) {
      entries.set(fileName, compressedSlice);
    } else if (compressionMethod === 8) {
      const inflated = zlib.inflateRawSync(compressedSlice, {
        maxOutputLength: MAX_UNCOMPRESSED_ZIP_ENTRY_BYTES,
      });
      entries.set(fileName, inflated);
    }
  }
  return entries;
}

function extractTextFromXlsx(buffer: Buffer): string {
  const entries = extractZipEntries(buffer);

  // Parse sharedStrings.xml if present
  const sharedStrings: string[] = [];
  const sharedStringsBuf = entries.get('xl/sharedStrings.xml');
  if (sharedStringsBuf) {
    const xml = sharedStringsBuf.toString('utf8');
    const siMatches = xml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g);
    for (const m of siMatches) {
      const inner = m[1];
      const parts: string[] = [];
      for (const tMatch of inner.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)) {
        parts.push(decodeXmlEntities(tMatch[1]));
      }
      sharedStrings.push(parts.join(''));
    }
  }

  // Resolve sheet names from xl/workbook.xml
  const sheetNames: string[] = [];
  const workbookBuf = entries.get('xl/workbook.xml');
  if (workbookBuf) {
    const wbXml = workbookBuf.toString('utf8');
    for (const sMatch of wbXml.matchAll(/<sheet\b[^>]*\bname="([^"]+)"[^>]*>/g)) {
      sheetNames.push(decodeXmlEntities(sMatch[1]));
    }
  }

  const sheetPaths = Array.from(entries.keys())
    .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k))
    .sort((a, b) => {
      const na = Number(a.match(/sheet(\d+)\.xml/)?.[1] || 0);
      const nb = Number(b.match(/sheet(\d+)\.xml/)?.[1] || 0);
      return na - nb;
    });

  if (sheetPaths.length === 0) {
    throw new Error('File Excel (.xlsx) tidak memiliki lembar kerja yang dapat dibaca.');
  }

  const outputSections: string[] = [];
  sheetPaths.forEach((sheetPath, idx) => {
    const sheetBuf = entries.get(sheetPath);
    if (!sheetBuf) return;
    const sheetXml = sheetBuf.toString('utf8');
    const sheetTitle = sheetNames[idx] || `Sheet ${idx + 1}`;
    const rowsOutput: string[] = [];

    for (const rowMatch of sheetXml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const rowXml = rowMatch[1];
      const cellValues: string[] = [];

      for (const cellMatch of rowXml.matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)) {
        const attrs = cellMatch[1];
        const cellInner = cellMatch[2];
        const refMatch = attrs.match(/\br="([A-Z]+)\d+"/);
        const typeMatch = attrs.match(/\bt="([^"]+)"/);
        const cellType = typeMatch ? typeMatch[1] : '';
        const colRef = refMatch ? refMatch[1] : '';

        let val = '';
        if (cellType === 'inlineStr') {
          const isParts: string[] = [];
          for (const tMatch of cellInner.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)) {
            isParts.push(decodeXmlEntities(tMatch[1]));
          }
          val = isParts.join('');
        } else {
          const vMatch = cellInner.match(/<v\b[^>]*>([\s\S]*?)<\/v>/);
          if (vMatch) {
            const rawVal = decodeXmlEntities(vMatch[1]);
            if (cellType === 's') {
              const sIdx = Number(rawVal);
              val = Number.isInteger(sIdx) && sIdx >= 0 && sIdx < sharedStrings.length ? sharedStrings[sIdx] : rawVal;
            } else {
              val = rawVal;
            }
          }
        }

        const cleaned = val.replace(/\s+/g, ' ').trim();
        if (cleaned) {
          cellValues.push(colRef ? `${colRef}:${cleaned}` : cleaned);
        }
      }

      if (cellValues.length > 0) {
        rowsOutput.push(cellValues.join(' | '));
      }
    }

    if (rowsOutput.length > 0) {
      outputSections.push(`=== ${sheetTitle} ===\n${rowsOutput.join('\n')}`);
    }
  });

  return outputSections.join('\n\n').slice(0, MAX_TEXT_CHARS);
}

function extractTextFromPptx(buffer: Buffer): string {
  const entries = extractZipEntries(buffer);
  const slidePaths = Array.from(entries.keys())
    .filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k))
    .sort((a, b) => {
      const na = Number(a.match(/slide(\d+)\.xml/)?.[1] || 0);
      const nb = Number(b.match(/slide(\d+)\.xml/)?.[1] || 0);
      return na - nb;
    });

  if (slidePaths.length === 0) {
    throw new Error('File PowerPoint (.pptx) tidak memiliki slide yang dapat dibaca.');
  }

  const outputSections: string[] = [];
  slidePaths.forEach((slidePath, idx) => {
    const slideBuf = entries.get(slidePath);
    if (!slideBuf) return;
    const slideXml = slideBuf.toString('utf8');
    const paragraphs: string[] = [];

    for (const pMatch of slideXml.matchAll(/<a:p\b[^>]*>([\s\S]*?)<\/a:p>/g)) {
      const pXml = pMatch[1];
      const textParts: string[] = [];
      for (const tMatch of pXml.matchAll(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g)) {
        textParts.push(decodeXmlEntities(tMatch[1]));
      }
      const line = textParts.join('').replace(/\s+/g, ' ').trim();
      if (line) paragraphs.push(line);
    }

    const slideNumMatch = slidePath.match(/slide(\d+)\.xml/);
    const notesPath = slideNumMatch ? `ppt/notesSlides/notesSlide${slideNumMatch[1]}.xml` : '';
    const notesBuf = notesPath ? entries.get(notesPath) : undefined;
    const noteLines: string[] = [];
    if (notesBuf) {
      const notesXml = notesBuf.toString('utf8');
      for (const tMatch of notesXml.matchAll(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g)) {
        const cleaned = decodeXmlEntities(tMatch[1]).replace(/\s+/g, ' ').trim();
        if (cleaned && !/^\d+$/.test(cleaned)) noteLines.push(cleaned);
      }
    }

    if (paragraphs.length > 0 || noteLines.length > 0) {
      const slideHeader = `=== Slide ${idx + 1} ===`;
      const body = paragraphs.join('\n');
      const notes = noteLines.length > 0 ? `\n[Catatan: ${noteLines.join(' ')}]` : '';
      outputSections.push(`${slideHeader}\n${body}${notes}`);
    }
  });

  return outputSections.join('\n\n').slice(0, MAX_TEXT_CHARS);
}

function stripHtmlTagsToText(html: string): string {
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

type DetectedFileKind = 'pdf' | 'image' | 'docx' | 'xlsx' | 'pptx' | 'text' | 'unsupported';

function detectDocumentFormat(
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

async function extractReadableTextByKind(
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

function isIsoDate(val: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function normalizeSemester(raw: string | undefined, startDate: string): 'Ganjil' | 'Genap' {
  if (raw === 'Ganjil' || raw === 'Genap') return raw;
  const month = Number(startDate.slice(5, 7));
  return month >= 7 ? 'Ganjil' : 'Genap';
}

function normalizeCategory(raw: string | undefined): KaldikCategory {
  if (raw && (KALDIK_CATEGORIES as readonly string[]).includes(raw)) {
    return raw as KaldikCategory;
  }
  const lower = (raw || '').toLowerCase();
  if (lower.includes('libur semester') || lower.includes('akhir tahun')) return 'Libur Semester';
  if (lower.includes('libur') || lower.includes('cuti')) return 'Hari Libur';
  if (lower.includes('rapor') || lower.includes('lhb')) return 'Pembagian Rapor';
  if (
    lower.includes('ujian') ||
    lower.includes('asesmen') ||
    lower.includes('pts') ||
    lower.includes('pas') ||
    lower.includes('sas') ||
    lower.includes('sts') ||
    lower.includes('anbk') ||
    lower.includes('sumatif')
  ) {
    return 'Ujian / Asesmen';
  }
  if (lower.includes('efektif') || lower.includes('hari pertama') || lower.includes('awal masuk')) {
    return 'Hari Efektif';
  }
  return 'Kegiatan Sekolah';
}

function sanitizeParsedResult(raw: Partial<ParsedKaldikPayload>, yearHint: string): ParsedKaldikPayload {
  const safeAcademicYear = String(raw.academicYear || yearHint || '2026/2027')
    .trim()
    .slice(0, 20);
  const safeSourceTitle = String(raw.sourceTitle || 'Kalender Pendidikan')
    .trim()
    .slice(0, 140);
  const safeSummary = String(raw.summary || '').trim().slice(0, 600);

  const rawEvents = Array.isArray(raw.events) ? raw.events : [];
  const cleanEvents: ParsedKaldikEvent[] = [];

  for (const item of rawEvents) {
    if (!item || typeof item !== 'object') continue;
    const title = String(item.title || '').replace(/\s+/g, ' ').trim().slice(0, 140);
    let startDate = String(item.startDate || '').trim().slice(0, 10);
    let endDate = String(item.endDate || startDate).trim().slice(0, 10);

    if (!title || !isIsoDate(startDate)) continue;
    if (!isIsoDate(endDate)) endDate = startDate;
    if (endDate < startDate) {
      const tmp = startDate;
      startDate = endDate;
      endDate = tmp;
    }

    const category = normalizeCategory(item.category);
    const semester = normalizeSemester(item.semester, startDate);
    const notes = String(item.notes || '').replace(/\s+/g, ' ').trim().slice(0, 300);

    cleanEvents.push({
      title,
      startDate,
      endDate,
      category,
      semester,
      notes,
    });
    if (cleanEvents.length >= 250) break;
  }

  cleanEvents.sort(
    (a, b) => a.startDate.localeCompare(b.startDate) || a.title.localeCompare(b.title)
  );

  return {
    academicYear: safeAcademicYear || '2026/2027',
    sourceTitle: safeSourceTitle || 'Kalender Pendidikan',
    summary: safeSummary,
    events: cleanEvents,
  };
}

function hasPdfSignature(buffer: Buffer): boolean {
  if (buffer.length < 5) return false;
  return buffer.subarray(0, Math.min(1024, buffer.length)).includes('%PDF-');
}

function parseJsonFromModel<T>(rawText: string): T {
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  }
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }
  cleaned = cleaned.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ');
  return JSON.parse(cleaned) as T;
}

function salvageTruncatedBookJson(rawText: string): {
  bookTitle?: string;
  authorOrPublisher?: string;
  detectedGradeLevel?: string;
  bookSummary?: string;
  chapters: Array<Record<string, unknown>>;
} | null {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ');

  const chaptersIdx = cleaned.search(/"chapters"\s*:\s*\[/);
  if (chaptersIdx < 0) return null;

  const arrStart = cleaned.indexOf('[', chaptersIdx);
  if (arrStart < 0) return null;

  const titleMatch = cleaned.match(/"bookTitle"\s*:\s*"((?:\\.|[^"\\])*)"/);
  const authorMatch = cleaned.match(/"authorOrPublisher"\s*:\s*"((?:\\.|[^"\\])*)"/);
  const gradeMatch = cleaned.match(/"detectedGradeLevel"\s*:\s*"(7|8|9)"/);
  const summaryMatch = cleaned.match(/"bookSummary"\s*:\s*"((?:\\.|[^"\\])*)"/);

  const decodeStr = (m: RegExpMatchArray | null): string | undefined => {
    if (!m) return undefined;
    try {
      return JSON.parse(`"${m[1]}"`) as string;
    } catch {
      return m[1];
    }
  };

  const chapters: Array<Record<string, unknown>> = [];
  let inString = false;
  let escape = false;
  let depth = 0;
  let objStart = -1;

  for (let i = arrStart + 1; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === '\\') {
      escape = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;

    if (ch === '{') {
      if (depth === 0) objStart = i;
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0 && objStart >= 0) {
        const slice = cleaned.slice(objStart, i + 1);
        try {
          const parsedObj = JSON.parse(slice) as Record<string, unknown>;
          chapters.push(parsedObj);
        } catch {
          // Lewati objek yang tidak valid
        }
        objStart = -1;
      }
    } else if (ch === ']' && depth === 0) {
      break;
    }
  }

  if (chapters.length === 0) return null;

  return {
    bookTitle: decodeStr(titleMatch),
    authorOrPublisher: decodeStr(authorMatch),
    detectedGradeLevel: gradeMatch?.[1],
    bookSummary: decodeStr(summaryMatch),
    chapters,
  };
}

async function uploadAndWaitForGeminiPdf(
  ai: GoogleGenAI,
  filePath: string,
  displayName: string
): Promise<{ fileUri: string; remoteName: string }> {
  const uploaded = await ai.files.upload({
    file: filePath,
    config: {
      mimeType: 'application/pdf',
      displayName: displayName.slice(0, 140),
    },
  });
  if (!uploaded.uri || !uploaded.name) {
    throw new Error('Gagal mengunggah dokumen PDF ke layanan pembaca AI.');
  }

  let current = uploaded;
  const deadline = Date.now() + 30000;
  while (String(current.state || '') === 'PROCESSING' && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    current = await ai.files.get({ name: uploaded.name });
  }

  if (String(current.state || '') === 'FAILED') {
    await ai.files.delete({ name: uploaded.name }).catch(() => undefined);
    throw new Error('Dokumen PDF gagal diproses karena struktur file tidak valid atau rusak.');
  }

  return {
    fileUri: current.uri || uploaded.uri,
    remoteName: current.name || uploaded.name,
  };
}

function mapPdfErrorToHttp(
  err: unknown,
  fallbackMsg: string
): { status: number; error: string } {
  console.error('[PDF Reader Error]', err);
  const rawMsg = err instanceof Error ? err.message : String(err || '');
  const lower = rawMsg.toLowerCase();

  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      error: 'Batas pemrosesan dokumen sementara tercapai. Silakan tunggu 30–60 detik lalu coba lagi.',
    };
  }
  if (
    lower.includes('403') ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key')
  ) {
    return {
      status: 403,
      error: 'Kunci API pembaca dokumen belum valid atau izin belum aktif. Periksa pengaturan Secrets.',
    };
  }
  if (lower.includes('password') || lower.includes('encrypted')) {
    return {
      status: 400,
      error: 'File PDF terkunci kata sandi. Hapus sandi PDF terlebih dahulu sebelum mengunggah.',
    };
  }
  if (err instanceof SyntaxError || lower.includes('json')) {
    return {
      status: 422,
      error:
        'Hasil pembacaan buku terlalu panjang sehingga terpotong. Coba bagi file PDF menjadi per semester atau unggah bagian daftar isi + bab utama.',
    };
  }
  if (
    lower.includes('invalid_argument') ||
    lower.includes('too many pages') ||
    lower.includes('token') ||
    lower.includes('unable to process') ||
    lower.includes('400')
  ) {
    return {
      status: 400,
      error:
        'Struktur atau jumlah halaman PDF melebihi batas pembacaan sekaligus. Coba cetak ulang ke PDF baru ("Save as PDF" / "Print to PDF") atau bagi file per semester.',
    };
  }
  if (lower.includes('503') || lower.includes('unavailable') || lower.includes('overloaded')) {
    return {
      status: 503,
      error: 'Layanan pembaca AI sedang sibuk sementara. Silakan coba unggah ulang beberapa saat lagi.',
    };
  }
  if (lower.includes('fetch failed') || lower.includes('econnreset') || lower.includes('enotfound')) {
    return {
      status: 502,
      error: 'Koneksi ke layanan pembaca dokumen terputus. Pastikan koneksi stabil lalu coba lagi.',
    };
  }
  if (lower.includes('timeout') || lower.includes('deadline') || lower.includes('etimedout')) {
    return {
      status: 504,
      error: 'Waktu pembacaan file PDF terlalu lama. Coba unggah ulang atau bagi file per semester.',
    };
  }
  if (rawMsg && !rawMsg.startsWith('{') && rawMsg.length < 220 && /pdf|dokumen|bab|gagal/i.test(rawMsg)) {
    return { status: 422, error: rawMsg };
  }
  return { status: 500, error: fallbackMsg };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '30mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/kaldik/parse', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const tokenMatch = authHeader.match(/^Bearer\s+(.+)$/);
    if (!tokenMatch) {
      res.status(401).json({ error: 'Sesi autentikasi tidak ditemukan. Silakan masuk ulang.' });
      return;
    }

    try {
      const decoded = await getAuth(firebaseApp).verifyIdToken(tokenMatch[1]);
      if (!decoded.email_verified) {
        res.status(403).json({ error: 'Email akun Google belum terverifikasi.' });
        return;
      }
    } catch {
      res.status(401).json({ error: 'Token sesi tidak valid atau kedaluwarsa. Silakan muat ulang halaman.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({ error: 'Layanan pembaca dokumen belum dikonfigurasi pada server.' });
      return;
    }

    const body = req.body as {
      fileName?: unknown;
      mimeType?: unknown;
      dataBase64?: unknown;
      academicYearHint?: unknown;
      extractedTextFallback?: unknown;
      extractedPageImages?: unknown;
    };

    const fileName = typeof body.fileName === 'string' ? body.fileName.trim().slice(0, 180) : '';
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
    const dataBase64 = typeof body.dataBase64 === 'string' ? body.dataBase64.trim() : '';
    const academicYearHint =
      typeof body.academicYearHint === 'string' ? body.academicYearHint.trim().slice(0, 20) : '2026/2027';
    const extractedTextFallback =
      typeof body.extractedTextFallback === 'string'
        ? body.extractedTextFallback.trim().slice(0, MAX_TEXT_CHARS)
        : '';
    const extractedPageImages = Array.isArray(body.extractedPageImages)
      ? body.extractedPageImages
          .filter(
            (img): img is { pageNum?: number; base64Jpeg: string } =>
              Boolean(
                img &&
                  typeof img === 'object' &&
                  typeof (img as { base64Jpeg?: unknown }).base64Jpeg === 'string' &&
                  (img as { base64Jpeg: string }).base64Jpeg.length > 0
              )
          )
          .slice(0, 14)
      : [];

    if (!fileName || (!dataBase64 && !extractedTextFallback && extractedPageImages.length === 0)) {
      res.status(400).json({ error: 'File dokumen tidak lengkap. Pilih file Kaldik terlebih dahulu.' });
      return;
    }

    const fileBuffer = dataBase64 ? Buffer.from(dataBase64, 'base64') : Buffer.alloc(0);
    if (fileBuffer.length > MAX_UPLOAD_BYTES) {
      res.status(400).json({
        error: 'Ukuran file Kaldik maksimal 18 MB.',
      });
      return;
    }

    const detected = detectDocumentFormat(fileName, mimeType, fileBuffer);
    if (detected.kind === 'unsupported') {
      res.status(400).json({
        error:
          'Format file belum didukung. Gunakan PDF, gambar/foto (PNG/JPG/WEBP), Word (.docx), Excel (.xlsx), PowerPoint (.pptx), HTML, CSV, atau TXT.',
      });
      return;
    }

    if (detected.kind === 'pdf' && fileBuffer.length > 0 && !hasPdfSignature(fileBuffer)) {
      res.status(400).json({ error: 'File PDF yang dipilih tidak valid atau rusak.' });
      return;
    }

    const promptInstruction = `Anda adalah asisten administrasi pendidikan Indonesia yang sangat teliti dan cermat dalam membaca dokumen Kalender Pendidikan (Kaldik) resmi sekolah / dinas pendidikan (format grid kalender 12 bulan, tabel, presentasi slide, gambar/scan, maupun daftar teks).

Tugas Anda:
Ekstrak SELURUH tanggal penting, agenda sekolah, hari libur, ujian/asesmen, pembagian rapor, libur semester, dan penanda hari efektif dari dokumen yang diunggah tanpa melewatkan satu bulan pun.
Tahun ajaran acuan saat ini: "${academicYearHint}" (gunakan tahun ajaran yang tertulis pada dokumen apabila disebutkan secara eksplisit).

Aturan ekstraksi wajib:
1. Format tanggal HARUS YYYY-MM-DD (contoh: 2026-07-13). Periksa bulan dan tahun setiap kolom/tabel agar tidak tertukar antara Semester Ganjil (Jul–Des) dan Genap (Jan–Jun).
2. Jika suatu kegiatan berlangsung beberapa hari (rentang tanggal, misal 14-16 Juli atau 21 Des s.d. 2 Jan), isi startDate dan endDate sesuai awal dan akhir rentang. Jika hanya 1 hari, startDate dan endDate sama.
3. Jika dokumen berbentuk grid kotak kalender bulanan (angka tanggal yang diberi warna/simbol/kode seperti MPLS, PTS/STS, PAS/SAS, LHB/Rapor, Libur, dsb.), baca keterangan legenda/catatan kaki dengan cermat dan hubungkan warna/kode tersebut dengan tanggal tepatnya pada bulan dan tahun terkait!
4. Pilih category secara akurat dari tepat 6 nilai berikut:
   - "Hari Efektif" (awal masuk sekolah, hari efektif belajar, akhir semester)
   - "Hari Libur" (libur nasional, cuti bersama, libur keagamaan seperti Idul Fitri / Idul Adha / Maulid / Awal Ramadhan)
   - "Ujian / Asesmen" (STS/PTS, SAS/PAS/PAT, ANBK, TKA, Asesmen Sumatif/Akhir Jenjang)
   - "Kegiatan Sekolah" (MPLS, pesantren kilat/pondok Ramadhan, classmeeting, upacara/peringatan hari besar, proyek P5/kokurikuler)
   - "Pembagian Rapor" (penerimaan/pembagian rapor/LHB semester ganjil/genap)
   - "Libur Semester" (libur jeda semester ganjil / genap / libur akhir tahun pelajaran)
5. Pilih semester: "Ganjil" (Juli-Desember) atau "Genap" (Januari-Juni).
6. Tulis title singkat, jelas, dan informatif dalam Bahasa Indonesia. Tambahkan rincian penting (seperti nama kelas/kode legenda) ke kolom notes jika ada.
7. Jangan mengarang tanggal yang tidak terdapat atau tidak tersirat jelas dalam dokumen.`;

    const kaldikSchema = {
      type: Type.OBJECT,
      properties: {
        academicYear: {
          type: Type.STRING,
          description: 'Tahun ajaran kalender pendidikan, misalnya 2026/2027',
        },
        sourceTitle: {
          type: Type.STRING,
          description: 'Judul dokumen atau dinas/sekolah penerbit kalender pendidikan',
        },
        summary: {
          type: Type.STRING,
          description: 'Ringkasan singkat isi kalender pendidikan yang terbaca',
        },
        events: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              startDate: { type: Type.STRING, description: 'Format YYYY-MM-DD' },
              endDate: { type: Type.STRING, description: 'Format YYYY-MM-DD' },
              category: {
                type: Type.STRING,
                enum: [...KALDIK_CATEGORIES],
              },
              semester: {
                type: Type.STRING,
                enum: ['Ganjil', 'Genap'],
              },
              notes: { type: Type.STRING },
            },
            required: ['title', 'startDate', 'endDate', 'category', 'semester'],
          },
        },
      },
      required: ['academicYear', 'sourceTitle', 'events'],
    };

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    let tempPdfPath: string | undefined;
    let remoteFileName: string | undefined;

    try {
      type ModelPart =
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
        | { fileData: { fileUri: string; mimeType: string } };

      const contentsParts: ModelPart[] = [{ text: promptInstruction }];

      if (detected.kind === 'pdf') {
        if (fileBuffer.length > 2 * 1024 * 1024) {
          tempPdfPath = path.join(os.tmpdir(), `kaldik_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.pdf`);
          fs.writeFileSync(tempPdfPath, fileBuffer);
          const uploaded = await uploadAndWaitForGeminiPdf(ai, tempPdfPath, fileName);
          remoteFileName = uploaded.remoteName;
          contentsParts.push({
            fileData: { fileUri: uploaded.fileUri, mimeType: 'application/pdf' },
          });
        } else if (fileBuffer.length > 0) {
          contentsParts.push({
            inlineData: {
              mimeType: 'application/pdf',
              data: fileBuffer.toString('base64'),
            },
          });
        } else if (extractedTextFallback) {
          contentsParts.push({
            text: `Teks isi dokumen PDF (${fileName}):\n\n${extractedTextFallback}`,
          });
        }
      } else if (detected.kind === 'image') {
        contentsParts.push({
          inlineData: {
            mimeType: detected.normalizedMime,
            data: fileBuffer.toString('base64'),
          },
        });
      } else {
        const extractedText = await extractReadableTextByKind(fileBuffer, detected.kind, detected.ext);
        if (!extractedText.trim()) {
          res.status(400).json({ error: `Dokumen (${fileName}) kosong atau tidak memiliki teks yang terbaca.` });
          return;
        }
        contentsParts.push({
          text: `Isi dokumen Kaldik (${fileName}):\n\n${extractedText}`,
        });
      }

      const runKaldikModel = async (
        parts: ModelPart[],
        level: ThinkingLevel
      ): Promise<ParsedKaldikPayload | null> => {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: parts,
          config: {
            thinkingConfig: { thinkingLevel: level },
            responseMimeType: 'application/json',
            responseSchema: kaldikSchema,
          },
        });
        const rawText = response.text || '';
        if (!rawText.trim()) return null;
        const parsedJson = parseJsonFromModel<Partial<ParsedKaldikPayload>>(rawText);
        return sanitizeParsedResult(parsedJson, academicYearHint);
      };

      let sanitized: ParsedKaldikPayload | null = null;
      try {
        sanitized = await runKaldikModel(contentsParts, ThinkingLevel.MEDIUM);
      } catch (primaryErr) {
        if (!extractedTextFallback && extractedPageImages.length === 0) {
          throw primaryErr;
        }
        console.warn('[Kaldik] Mencoba fallback setelah error primer:', primaryErr);
      }

      // Fallback tahap 2: gunakan teks PDF.js dan/atau gambar halaman scan PDF
      if (
        (!sanitized || sanitized.events.length === 0) &&
        (extractedTextFallback || extractedPageImages.length > 0)
      ) {
        const fallbackParts: ModelPart[] = [{ text: promptInstruction }];
        if (extractedTextFallback) {
          fallbackParts.push({
            text: `Teks hasil pembacaan file (${fileName}):\n\n${extractedTextFallback}`,
          });
        }
        extractedPageImages.forEach((img) => {
          fallbackParts.push({
            text: `Halaman ${img.pageNum || ''} dari dokumen "${fileName}":`,
          });
          fallbackParts.push({
            inlineData: {
              mimeType: 'image/jpeg',
              data: img.base64Jpeg,
            },
          });
        });
        sanitized = await runKaldikModel(fallbackParts, ThinkingLevel.LOW);
      }

      if (!sanitized || sanitized.events.length === 0) {
        res.status(422).json({
          error:
            'Tidak ditemukan tanggal kegiatan kalender pendidikan yang valid pada file ini. Pastikan file berisi kalender atau daftar tanggal yang jelas.',
        });
        return;
      }

      res.json(sanitized);
    } catch (err) {
      const mapped = mapPdfErrorToHttp(
        err,
        'Terjadi kendala saat membaca dokumen Kaldik. Pastikan file tidak rusak atau terenkripsi sandi.'
      );
      res.status(mapped.status).json({ error: mapped.error });
    } finally {
      if (tempPdfPath && fs.existsSync(tempPdfPath)) {
        fs.unlinkSync(tempPdfPath);
      }
      if (remoteFileName) {
        await ai.files.delete({ name: remoteFileName }).catch(() => undefined);
      }
    }
  });

  // --- Buku & Bahan Ajar Multi-Format: Upload Bertahap / Langsung, Auto-Read All Chapters, Stream & Manage ---
  const TEXTBOOKS_ROOT = path.resolve(import.meta.dirname, '.data', 'textbooks');
  const ALLOWED_PAI_ELEMENTS = [
    "Al-Qur'an dan Hadis",
    'Akidah',
    'Akhlak',
    'Fikih',
    'Sejarah Peradaban Islam',
    'Umum',
  ] as const;

  const verifyBearerUid = async (req: Request, res: Response): Promise<string | null> => {
    const authHeader = req.headers.authorization || '';
    const tokenMatch = authHeader.match(/^Bearer\s+(.+)$/);
    if (!tokenMatch) {
      res.status(401).json({ error: 'Sesi autentikasi tidak ditemukan. Silakan masuk ulang.' });
      return null;
    }
    try {
      const decoded = await getAuth(firebaseApp).verifyIdToken(tokenMatch[1]);
      if (!decoded.email_verified) {
        res.status(403).json({ error: 'Email akun Google belum terverifikasi.' });
        return null;
      }
      return decoded.uid;
    } catch {
      res.status(401).json({ error: 'Token sesi tidak valid atau kedaluwarsa. Silakan muat ulang halaman.' });
      return null;
    }
  };

  const resolveSafeTextbookPath = (uid: string, bookId: string, ext = '.pdf'): string | null => {
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(uid) || !/^[a-zA-Z0-9_-]{4,128}$/.test(bookId)) {
      return null;
    }
    const userDir = path.resolve(TEXTBOOKS_ROOT, uid);
    const targetPath = path.resolve(userDir, `${bookId}${ext}`);
    if (!targetPath.startsWith(userDir + path.sep)) return null;
    return targetPath;
  };

  const decodeHeaderStr = (val: unknown, fallback: string, maxLen: number): string => {
    if (typeof val !== 'string' || !val.trim()) return fallback;
    try {
      return decodeURIComponent(val).trim().slice(0, maxLen) || fallback;
    } catch {
      return val.trim().slice(0, maxLen) || fallback;
    }
  };

  interface LkpdDraftOutput {
    lkpdTitle: string;
    learningObjectives: string;
    toolsAndMaterials: string;
    workSteps: string;
    activitiesAndQuestions: string;
    assessmentRubric: string;
    estimatedMinutes: number;
  }

  interface ModulAjarDraftOutput {
    moduleTitle: string;
    phase: string;
    meetingCount: number;
    kompetensiAwal: string;
    profilPelajar: string;
    saranaPrasarana: string;
    targetPesertaDidik: string;
    modelPembelajaran: string;
    capaianPembelajaran: string;
    tujuanPembelajaran: string;
    pemahamanBermakna: string;
    pertanyaanPemantik: string;
    kegiatanPembelajaran: string;
    asesmen: string;
    pengayaanRemedial: string;
    refleksi: string;
    bahanBacaan: string;
    glosarium: string;
    daftarPustaka: string;
  }

  interface TextbookChapterOutput {
    kdCode: string;
    topicTitle: string;
    semester: 'Ganjil' | 'Genap';
    elementPai: (typeof ALLOWED_PAI_ELEMENTS)[number];
    competencyBasic: string;
    indicators: string;
    subMaterials: string;
    pageRange: string;
    allocationJp: number;
    lkpd?: LkpdDraftOutput;
    modulAjar?: ModulAjarDraftOutput;
  }

  interface AnalyzedTextbookResponse {
    bookTitle: string;
    authorOrPublisher: string;
    detectedGradeLevel: '7' | '8' | '9';
    detectedSubject: string;
    bookSummary: string;
    fileSizeBytes: number;
    chapters: TextbookChapterOutput[];
  }

  const buildDeterministicLkpdFallback = (
    chapter: {
      kdCode?: string;
      topicTitle: string;
      competencyBasic: string;
      indicators: string;
      subMaterials?: string;
      allocationJp?: number;
    },
    subjectName: string,
    gradeLevel: string
  ): LkpdDraftOutput => {
    const cleanTopic = chapter.topicTitle.trim().slice(0, 150);
    const firstIpks = chapter.indicators
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 3);
    const subLines = (chapter.subMaterials || '')
      .split(/\r?\n/)
      .map((l) => l.replace(/^[•\-*]\s*/, '').trim())
      .filter(Boolean)
      .slice(0, 3);

    const isQuranOnly =
      subjectName.toLowerCase().includes("al-qur'an") &&
      !subjectName.toLowerCase().includes('budi pekerti');

    const tools = isQuranOnly
      ? '1. Mushaf Al-Qur’an / Juz ‘Amma\n2. Buku Ajar & Catatan Tajwid\n3. Alat tulis'
      : '1. Buku Paket & Al-Qur’an Terjemah\n2. Lembar Kerja Peserta Didik (LKPD)\n3. Alat tulis';

    const objectives =
      firstIpks.length > 0
        ? `Setelah mengerjakan LKPD ini, peserta didik Kelas ${gradeLevel} diharapkan mampu:\n${firstIpks.join('\n')}`
        : `Peserta didik mampu memahami dan mempraktikkan materi ${cleanTopic}.`;

    const workSteps = isQuranOnly
      ? `1. Mulailah dengan membaca basmalah dan niat belajar yang ikhlas.\n2. Pelajari kaidah bacaan dan contoh ayat pada materi "${cleanTopic}".\n3. Kerjakan seluruh tugas identifikasi ayat dan latihan praktik membaca secara teliti.\n4. Periksakan hasil bacaan kepada teman berpasangan atau guru.`
      : `1. Bacalah basmalah dan cermati Kompetensi Dasar serta Indikator pada lembar kerja ini.\n2. Pelajari ringkasan materi "${cleanTopic}" dari buku ajar.\n3. Diskusikan dan tuliskan jawaban setiap pertanyaan dengan bahasa yang jelas dan santun.\n4. Presentasikan atau kumpulkan hasil kerja tepat waktu.`;

    const subTopicFocus = subLines[0] || cleanTopic;
    const activitiesAndQuestions = isQuranOnly
      ? `A. Pemahaman Kaidah & Konsep\n1. Jelaskan pokok pembahasan utama tentang ${subTopicFocus} berdasarkan buku ajar!\n2. Tuliskan minimal 2 contoh potongan ayat Al-Qur’an yang berkaitan dengan materi "${cleanTopic}" beserta keterangan hukum bacaannya!\n\nB. Praktik Tilawah / Penerapan\n3. Latihlah pelafalan ayat-ayat contoh secara berpasangan, lalu catat poin tajwid atau makhraj yang masih perlu diperbaiki!\n4. Apa hikmah membaca Al-Qur’an sesuai kaidah pada materi ini dalam ibadah harianmu?`
      : `A. Eksplorasi Konsep & Pemahaman\n1. Jelaskan inti pemahaman dari materi "${cleanTopic}" sesuai Kompetensi Dasar (${chapter.kdCode || 'KD terkait'})!\n2. Uraikan hubungan ${subTopicFocus} dengan dalil naqli atau prinsip ajaran Islam yang telah dipelajari!\n\nB. Analisis & Penerapan Budi Pekerti\n3. Berikan 2 contoh sikap atau perilaku nyata di lingkungan sekolah dan rumah yang mencerminkan materi "${cleanTopic}"!\n4. Bagaimana langkah perbaikan diri yang dapat kamu lakukan mulai minggu ini terkait nilai pada materi tersebut?`;

    const assessmentRubric =
      '• Ketepatan isi & dalil/konsep (Skor maksimal 40)\n• Kedalaman analisis & contoh penerapan nyata (Skor maksimal 35)\n• Kelengkapan, kerapian tulisan, dan sikap kerja/praktik (Skor maksimal 25)\n• Total Nilai = Jumlah skor perolehan (0–100)';

    const estMins = Math.max(30, Math.min(120, Math.round((chapter.allocationJp || 3) >= 6 ? 80 : 60)));

    return {
      lkpdTitle: `LKPD: ${cleanTopic}`.slice(0, 180),
      learningObjectives: objectives.slice(0, 1200),
      toolsAndMaterials: tools.slice(0, 600),
      workSteps: workSteps.slice(0, 1800),
      activitiesAndQuestions: activitiesAndQuestions.slice(0, 4500),
      assessmentRubric: assessmentRubric.slice(0, 1800),
      estimatedMinutes: estMins,
    };
  };

  const sanitizeLkpdDraft = (
    raw: Partial<LkpdDraftOutput> | undefined,
    fallback: LkpdDraftOutput
  ): LkpdDraftOutput => {
    if (!raw || typeof raw !== 'object') return fallback;
    const est = Number(raw.estimatedMinutes);
    return {
      lkpdTitle: String(raw.lkpdTitle || '').trim().slice(0, 180) || fallback.lkpdTitle,
      learningObjectives:
        String(raw.learningObjectives || '').trim().slice(0, 1200) || fallback.learningObjectives,
      toolsAndMaterials:
        String(raw.toolsAndMaterials || '').trim().slice(0, 600) || fallback.toolsAndMaterials,
      workSteps: String(raw.workSteps || '').trim().slice(0, 1800) || fallback.workSteps,
      activitiesAndQuestions:
        String(raw.activitiesAndQuestions || '').trim().slice(0, 4500) ||
        fallback.activitiesAndQuestions,
      assessmentRubric:
        String(raw.assessmentRubric || '').trim().slice(0, 1800) || fallback.assessmentRubric,
      estimatedMinutes: Number.isFinite(est)
        ? Math.max(15, Math.min(240, Math.round(est)))
        : fallback.estimatedMinutes,
    };
  };

  async function generateLkpdsBatchWithAi(
    ai: GoogleGenAI,
    params: {
      bookTitle: string;
      subject: string;
      gradeLevel: string;
      chapters: TextbookChapterOutput[];
      extraContext?: string;
    }
  ): Promise<LkpdDraftOutput[]> {
    const { bookTitle, subject, gradeLevel, chapters, extraContext = '' } = params;
    const isAlQuranOnly =
      subject.toLowerCase().includes("al-qur'an") &&
      !subject.toLowerCase().includes('budi pekerti');

    const lkpdBatchSchema = {
      type: Type.OBJECT,
      properties: {
        worksheets: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              chapterIndex: { type: Type.INTEGER },
              lkpdTitle: { type: Type.STRING },
              learningObjectives: { type: Type.STRING },
              toolsAndMaterials: { type: Type.STRING },
              workSteps: { type: Type.STRING },
              activitiesAndQuestions: { type: Type.STRING },
              assessmentRubric: { type: Type.STRING },
              estimatedMinutes: { type: Type.INTEGER },
            },
            required: [
              'chapterIndex',
              'lkpdTitle',
              'learningObjectives',
              'workSteps',
              'activitiesAndQuestions',
              'assessmentRubric',
              'estimatedMinutes',
            ],
          },
        },
      },
      required: ['worksheets'],
    };

    const chaptersPayload = chapters.map((ch, idx) => ({
      chapterIndex: idx,
      kdCode: ch.kdCode,
      topicTitle: ch.topicTitle,
      semester: ch.semester,
      competencyBasic: ch.competencyBasic,
      indicators: ch.indicators,
      subMaterials: ch.subMaterials,
      allocationJp: ch.allocationJp,
    }));

    const prompt = `Anda adalah guru SMP profesional di Indonesia yang menyusun Lembar Kerja Peserta Didik (LKPD) siap cetak berdasarkan buku ajar dan perangkat KD/IPK.

Konteks Dokumen:
- Judul Buku/Sumber: "${bookTitle}"
- Mata Pelajaran: "${subject}"
- Jenjang Kelas: Kelas ${gradeLevel} SMP
${
  isAlQuranOnly
    ? '- Catatan Khusus Mapel: Mata pelajaran ini khusus Pendidikan Al-Qur’an (fokus pada membaca Al-Qur’an, makharijul huruf, tajwid, tartil, tilawah, atau hafalan ayat—BUKAN elemen fikih/akidah umum).'
    : '- Catatan Khusus Mapel: Mata pelajaran ini mencakup pemahaman keislaman sekaligus pembentukan akhlak / budi pekerti peserta didik.'
}
${extraContext ? `\nKutipan Konteks Materi dari Buku:\n${extraContext.slice(0, 8000)}\n` : ''}
Buatlah tepat ${chapters.length} LKPD (masing-masing 1 untuk setiap chapterIndex 0 s.d. ${chapters.length - 1}) berdasarkan daftar bab berikut:
${JSON.stringify(chaptersPayload, null, 2)}

Aturan wajib untuk setiap LKPD:
1. Bahasa Indonesia baku, edukatif, ramah siswa SMP, dan siap langsung dicetak untuk dikerjakan siswa.
2. lkpdTitle: judul lembar kerja menarik & spesifik (contoh: "LKPD Bab 1: Mengidentifikasi Hukum Nun Sukun pada Juz 30").
3. learningObjectives: 2–3 poin tujuan pembelajaran operasional yang diturunkan langsung dari KD dan IPK bab tersebut (pisahkan per baris).
4. toolsAndMaterials: daftar singkat alat/bahan/sumber belajar yang dibutuhkan siswa.
5. workSteps: 3–5 langkah pengerjaan LKPD yang runtut untuk siswa.
6. activitiesAndQuestions: bagian utama LKPD berisi 2 aktivitas terstruktur (mis. "Aktivitas 1: Pemahaman & Analisis" dan "Aktivitas 2: Tugas Praktik / Penerapan") dengan 4–6 soal/tugas konkret yang sesuai dengan sub-materi dan IPK bab tersebut. Jangan kosongkan soal!
7. assessmentRubric: rubrik penskoran singkat untuk guru (kriteria + bobot skor total 100).
8. estimatedMinutes: estimasi waktu pengerjaan dalam menit (30–90).`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: [{ text: prompt }],
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: lkpdBatchSchema,
      },
    });

    const rawText = response.text || '';
    const parsed = parseJsonFromModel<{
      worksheets?: Array<Partial<LkpdDraftOutput> & { chapterIndex?: number }>;
    }>(rawText);

    const byIndex = new Map<number, Partial<LkpdDraftOutput>>();
    (parsed.worksheets || []).forEach((w, arrIdx) => {
      const idx =
        typeof w.chapterIndex === 'number' && Number.isInteger(w.chapterIndex)
          ? w.chapterIndex
          : arrIdx;
      byIndex.set(idx, w);
    });

    return chapters.map((ch, idx) => {
      const fallback = buildDeterministicLkpdFallback(ch, subject, gradeLevel);
      return sanitizeLkpdDraft(byIndex.get(idx), fallback);
    });
  }

  const buildDeterministicModulAjarFallback = (
    chapter: {
      kdCode?: string;
      topicTitle: string;
      semester?: 'Ganjil' | 'Genap';
      elementPai?: string;
      competencyBasic: string;
      indicators: string;
      subMaterials?: string;
      pageRange?: string;
      allocationJp?: number;
    },
    subjectName: string,
    gradeLevel: string,
    bookTitle?: string
  ): ModulAjarDraftOutput => {
    const cleanTopic = chapter.topicTitle.trim().slice(0, 150) || 'Materi Pembelajaran';
    const kdLabel = (chapter.kdCode || '').trim();
    const gradeRoman = gradeLevel === '7' ? 'VII' : gradeLevel === '8' ? 'VIII' : 'IX';
    const allocationJp = Math.max(1, Math.min(60, Math.round(chapter.allocationJp || 6)));
    const subLines = (chapter.subMaterials || '')
      .split(/\r?\n/)
      .map((l) => l.replace(/^(?:pertemuan\s*\d+\s*[:\-–.]?\s*|\d+[.)]\s*|[•\-*]\s*)/i, '').trim())
      .filter(Boolean);
    const indLines = chapter.indicators
      .split(/\r?\n/)
      .map((l) => l.replace(/^(?:\d+[.)]\s*|[•\-*]\s*)/, '').trim())
      .filter(Boolean);

    const effectiveMeetings =
      subLines.length > 0
        ? subLines.slice(0, 8)
        : Array.from(
            { length: Math.max(2, Math.min(4, Math.round(allocationJp / 2))) },
            (_, i) =>
              i === 0
                ? `Pengenalan Konsep & Dalil: ${cleanTopic}`
                : i === Math.max(2, Math.min(4, Math.round(allocationJp / 2))) - 1
                  ? `Penerapan, Refleksi & Evaluasi: ${cleanTopic}`
                  : `Pendalaman Materi (${i + 1}): ${cleanTopic}`
          );
    const meetingCount = effectiveMeetings.length;

    const isAlQuranOnly =
      subjectName.toLowerCase().includes("al-qur'an") &&
      !subjectName.toLowerCase().includes('budi pekerti');

    const kegiatanPerMeeting = effectiveMeetings
      .map((sub, idx) => {
        const focusInd = indLines[idx] || indLines[0] || chapter.competencyBasic || cleanTopic;
        return [
          `=== PERTEMUAN ${idx + 1}: ${sub} ===`,
          `• Pendahuluan (15 menit): Salam, doa bersama, tadarus singkat, pengecekan kehadiran, apersepsi mengaitkan materi "${sub}", serta penyampaian tujuan pembelajaran.`,
          `• Kegiatan Inti (60 menit):`,
          isAlQuranOnly
            ? `  1. Guru mencontohkan pelafalan makhraj/tajwid terkait "${sub}" secara talaqqi.\n  2. Peserta didik menyimak dan menirukan bacaan secara klasikal maupun berpasangan.\n  3. Eksplorasi dan latihan identifikasi kaidah bacaan sesuai buku ajar${chapter.pageRange ? ` (${chapter.pageRange})` : ''}.\n  4. Umpan balik langsung terhadap kelancaran dan ketepatan bacaan (${focusInd}).`
            : `  1. Peserta didik mengamati materi "${sub}" dari buku ajar${chapter.pageRange ? ` (${chapter.pageRange})` : ''}.\n  2. Diskusi kelompok menganalisis konsep dan keterkaitan dengan dalil naqli.\n  3. Presentasi temuan kelompok / demonstrasi praktik nilai terkait (${focusInd}).\n  4. Penguatan konsep dan klarifikasi bersama guru.`,
          `• Penutup (15 menit): Menyimpulkan materi "${sub}", refleksi singkat, informasi materi pertemuan berikutnya, dan doa penutup.`,
        ].join('\n');
      })
      .join('\n\n')
      .slice(0, 6000);

    const bookCitation = bookTitle
      ? `"${bookTitle}"${chapter.pageRange ? ` (${chapter.pageRange})` : ''}`
      : `Buku Paket ${subjectName} Kelas ${gradeRoman}${chapter.pageRange ? ` (${chapter.pageRange})` : ''}`;

    return {
      moduleTitle: `Modul Ajar ${kdLabel ? `${kdLabel}: ` : ''}${cleanTopic}`.slice(0, 180),
      phase: `Fase D (SMP Kelas ${gradeRoman})`.slice(0, 40),
      meetingCount,
      kompetensiAwal: (isAlQuranOnly
        ? `Peserta didik telah mengenal huruf hijaiyah dasar dan mampu membaca ayat-ayat pendek Al-Qur’an sebelum mempelajari materi ${cleanTopic}.`
        : `Peserta didik telah memiliki pengalaman belajar dasar mengenai ajaran Islam dan sikap terpuji yang berkaitan dengan ${cleanTopic}.`
      ).slice(0, 1000),
      profilPelajar:
        'Beriman, bertakwa kepada Tuhan Yang Maha Esa, dan berakhlak mulia; Bernalar kritis; Bergotong royong; Mandiri; serta Profil Pelajar Rahmatan lil ‘Alamin (Taaddub, Qudwah, Tasamuh).'.slice(
          0,
          800
        ),
      saranaPrasarana: (isAlQuranOnly
        ? `Mushaf Al-Qur’an / Juz ‘Amma, ${bookCitation}, papan tulis, kartu tajwid/makhraj, audio murattal, dan LKPD.`
        : `${bookCitation}, Mushaf Al-Qur’an & Terjemah, LCD Proyektor, papan tulis, lembar aktivitas siswa (LKPD).`
      ).slice(0, 800),
      targetPesertaDidik: `Peserta didik reguler / tipikal Kelas ${gradeRoman} SMP (dapat diadaptasi untuk pendampingan khusus maupun pengayaan).`.slice(
        0,
        400
      ),
      modelPembelajaran: (isAlQuranOnly
        ? 'Talaqqi, Drill & Practice, dan Peer Tutoring (Tatap Muka)'
        : 'Discovery Learning & Cooperative Learning (Tatap Muka)'
      ).slice(0, 300),
      capaianPembelajaran: (chapter.competencyBasic || `Peserta didik memahami dan menerapkan materi ${cleanTopic}.`).slice(
        0,
        1500
      ),
      tujuanPembelajaran: (indLines.length > 0
        ? indLines.map((line, idx) => `${idx + 1}. ${line}`).join('\n')
        : `1. Menjelaskan pokok konsep ${cleanTopic}.\n2. Menerapkan nilai dan keterampilan ${cleanTopic} dalam kehidupan sehari-hari.`
      ).slice(0, 1500),
      pemahamanBermakna:
        `Dengan menguasai materi ${cleanTopic}, peserta didik mampu menumbuhkan kesadaran beragama yang kuat serta menampilkan akhlak mulia dalam lingkungan keluarga, sekolah, dan masyarakat.`.slice(
          0,
          1000
        ),
      pertanyaanPemantik: [
        `1. Apa yang kamu ketahui tentang pokok bahasan "${cleanTopic}" dalam kehidupan sehari-hari?`,
        `2. Mengapa seorang muslim perlu memahami dan mengamalkan nilai yang terkandung dalam ${cleanTopic}?`,
        `3. Bagaimana langkah nyata yang dapat kita praktikkan di sekolah setelah mempelajari bab ini?`,
      ]
        .join('\n')
        .slice(0, 1000),
      kegiatanPembelajaran: kegiatanPerMeeting,
      asesmen: [
        '1. Asesmen Diagnostik (Awal): Pertanyaan pemantik lisan untuk memetakan pemahaman awal peserta didik.',
        `2. Asesmen Formatif (Proses): Observasi keaktifan diskusi/praktik, penilaian LKPD, serta catatan kemajuan tiap pertemuan pada ${cleanTopic}.`,
        '3. Asesmen Sumatif (Akhir Bab): Tes tertulis/lisan/praktik sesuai indikator ketercapaian tujuan pembelajaran (KKTP >= 75).',
      ]
        .join('\n')
        .slice(0, 3500),
      pengayaanRemedial: [
        `• Pengayaan: Peserta didik yang telah melampaui KKTP diberi tugas pendalaman analisis dalil/kasus atau menjadi tutor sebaya pada materi ${cleanTopic}.`,
        '• Remedial: Peserta didik yang belum mencapai KKTP mendapat bimbingan terarah oleh guru dan latihan ulang pada indikator yang belum tuntas.',
      ]
        .join('\n')
        .slice(0, 1500),
      refleksi: [
        '• Refleksi Guru: Apakah seluruh tujuan pembelajaran tercapai? Bagian mana yang paling efektif dan perlu diperbaiki pada pertemuan berikutnya?',
        '• Refleksi Peserta Didik: Apa pemahaman baru yang diperoleh hari ini, dan sikap positif apa yang akan dibiasakan setelah belajar bab ini?',
      ]
        .join('\n')
        .slice(0, 1200),
      bahanBacaan: [
        `Sumber Utama: ${bookCitation}.`,
        `Ringkasan Pokok Materi: ${cleanTopic}`,
        ...effectiveMeetings.map((s, idx) => `${idx + 1}. ${s}`),
      ]
        .join('\n')
        .slice(0, 2500),
      glosarium: [
        `${cleanTopic}: Tema sentral pembelajaran pada ${kdLabel || 'bab ini'} yang menjadi fokus kompetensi peserta didik.`,
        'KKTP: Kriteria Ketercapaian Tujuan Pembelajaran sebagai acuan ketuntasan belajar.',
        'Profil Pelajar Pancasila: Karakter unggul peserta didik Indonesia yang beriman, mandiri, bernalar kritis, dan berakhlak mulia.',
      ]
        .join('\n')
        .slice(0, 2000),
      daftarPustaka: [
        `1. ${bookTitle ? bookTitle : `Buku Ajar ${subjectName} SMP Kelas ${gradeRoman}`}${chapter.pageRange ? `, hlm. ${chapter.pageRange}` : ''}.`,
        '2. Kementerian Pendidikan, Kebudayaan, Riset, dan Teknologi RI. Panduan Pembelajaran dan Asesmen Pendidikan Agama Islam SMP (Fase D).',
        '3. Al-Qur’an Al-Karim dan Terjemahnya, Kementerian Agama RI.',
      ]
        .join('\n')
        .slice(0, 1200),
    };
  };

  const sanitizeModulAjarDraft = (
    raw: Partial<ModulAjarDraftOutput> | undefined,
    fallback: ModulAjarDraftOutput
  ): ModulAjarDraftOutput => {
    if (!raw || typeof raw !== 'object') return fallback;
    const mc = Number(raw.meetingCount);
    return {
      moduleTitle: String(raw.moduleTitle || '').trim().slice(0, 180) || fallback.moduleTitle,
      phase: String(raw.phase || '').trim().slice(0, 40) || fallback.phase,
      meetingCount: Number.isFinite(mc) ? Math.max(1, Math.min(30, Math.round(mc))) : fallback.meetingCount,
      kompetensiAwal: String(raw.kompetensiAwal || '').trim().slice(0, 1000) || fallback.kompetensiAwal,
      profilPelajar: String(raw.profilPelajar || '').trim().slice(0, 800) || fallback.profilPelajar,
      saranaPrasarana: String(raw.saranaPrasarana || '').trim().slice(0, 800) || fallback.saranaPrasarana,
      targetPesertaDidik:
        String(raw.targetPesertaDidik || '').trim().slice(0, 400) || fallback.targetPesertaDidik,
      modelPembelajaran:
        String(raw.modelPembelajaran || '').trim().slice(0, 300) || fallback.modelPembelajaran,
      capaianPembelajaran:
        String(raw.capaianPembelajaran || '').trim().slice(0, 1500) || fallback.capaianPembelajaran,
      tujuanPembelajaran:
        String(raw.tujuanPembelajaran || '').trim().slice(0, 1500) || fallback.tujuanPembelajaran,
      pemahamanBermakna:
        String(raw.pemahamanBermakna || '').trim().slice(0, 1000) || fallback.pemahamanBermakna,
      pertanyaanPemantik:
        String(raw.pertanyaanPemantik || '').trim().slice(0, 1000) || fallback.pertanyaanPemantik,
      kegiatanPembelajaran:
        String(raw.kegiatanPembelajaran || '').trim().slice(0, 6000) || fallback.kegiatanPembelajaran,
      asesmen: String(raw.asesmen || '').trim().slice(0, 3500) || fallback.asesmen,
      pengayaanRemedial:
        String(raw.pengayaanRemedial || '').trim().slice(0, 1500) || fallback.pengayaanRemedial,
      refleksi: String(raw.refleksi || '').trim().slice(0, 1200) || fallback.refleksi,
      bahanBacaan: String(raw.bahanBacaan || '').trim().slice(0, 2500) || fallback.bahanBacaan,
      glosarium: String(raw.glosarium || '').trim().slice(0, 2000) || fallback.glosarium,
      daftarPustaka: String(raw.daftarPustaka || '').trim().slice(0, 1200) || fallback.daftarPustaka,
    };
  };

  async function generateModulAjarsBatchWithAi(
    ai: GoogleGenAI,
    params: {
      bookTitle: string;
      subject: string;
      gradeLevel: string;
      chapters: TextbookChapterOutput[];
      extraContext?: string;
    }
  ): Promise<ModulAjarDraftOutput[]> {
    const { bookTitle, subject, gradeLevel, chapters, extraContext = '' } = params;
    const isAlQuranOnly =
      subject.toLowerCase().includes("al-qur'an") &&
      !subject.toLowerCase().includes('budi pekerti');

    const modulBatchSchema = {
      type: Type.OBJECT,
      properties: {
        modules: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              chapterIndex: { type: Type.INTEGER },
              moduleTitle: { type: Type.STRING },
              phase: { type: Type.STRING },
              meetingCount: { type: Type.INTEGER },
              kompetensiAwal: { type: Type.STRING },
              profilPelajar: { type: Type.STRING },
              saranaPrasarana: { type: Type.STRING },
              targetPesertaDidik: { type: Type.STRING },
              modelPembelajaran: { type: Type.STRING },
              capaianPembelajaran: { type: Type.STRING },
              tujuanPembelajaran: { type: Type.STRING },
              pemahamanBermakna: { type: Type.STRING },
              pertanyaanPemantik: { type: Type.STRING },
              kegiatanPembelajaran: { type: Type.STRING },
              asesmen: { type: Type.STRING },
              pengayaanRemedial: { type: Type.STRING },
              refleksi: { type: Type.STRING },
              bahanBacaan: { type: Type.STRING },
              glosarium: { type: Type.STRING },
              daftarPustaka: { type: Type.STRING },
            },
            required: [
              'chapterIndex',
              'moduleTitle',
              'phase',
              'meetingCount',
              'kompetensiAwal',
              'profilPelajar',
              'saranaPrasarana',
              'targetPesertaDidik',
              'modelPembelajaran',
              'capaianPembelajaran',
              'tujuanPembelajaran',
              'pemahamanBermakna',
              'pertanyaanPemantik',
              'kegiatanPembelajaran',
              'asesmen',
              'pengayaanRemedial',
              'refleksi',
              'bahanBacaan',
              'glosarium',
              'daftarPustaka',
            ],
          },
        },
      },
      required: ['modules'],
    };

    const chaptersPayload = chapters.map((ch, idx) => ({
      chapterIndex: idx,
      kdCode: ch.kdCode,
      topicTitle: ch.topicTitle,
      semester: ch.semester,
      elementPai: ch.elementPai,
      competencyBasic: ch.competencyBasic,
      indicators: ch.indicators,
      subMaterials: ch.subMaterials,
      pageRange: ch.pageRange,
      allocationJp: ch.allocationJp,
    }));

    const gradeRoman = gradeLevel === '7' ? 'VII' : gradeLevel === '8' ? 'VIII' : 'IX';
    const prompt = `Anda adalah ahli kurikulum SMP di Indonesia yang menyusun MODUL AJAR LENGKAP Kurikulum Merdeka (Fase D) siap cetak & unduh berdasarkan buku ajar resmi.

Konteks Buku Ajar:
- Judul Buku/Sumber: "${bookTitle}"
- Mata Pelajaran: "${subject}"
- Jenjang: SMP Kelas ${gradeRoman} (Fase D)
${
  isAlQuranOnly
    ? '- Karakteristik Mapel: Khusus Pendidikan Al-Qur’an (fokus talaqqi, makharijul huruf, tajwid, tartil, tilawah, dan tahfiz).'
    : '- Karakteristik Mapel: Pendidikan Al-Qur’an dan Budi Pekerti (mencakup dalil naqli, pemahaman keislaman, ibadah, akhlak, dan sejarah peradaban Islam).'
}
${extraContext ? `\nKutipan Konteks Isi Buku:\n${extraContext.slice(0, 9000)}\n` : ''}
Susunlah tepat ${chapters.length} Modul Ajar lengkap (1 modul untuk setiap chapterIndex 0 s.d. ${chapters.length - 1}) dari daftar bab berikut:
${JSON.stringify(chaptersPayload, null, 2)}

Aturan kualitas wajib per Modul Ajar:
1. Bahasa Indonesia baku, sistematis, lengkap, dan langsung siap digunakan guru mengajar di kelas maupun diunduh ke Word.
2. kegiatanPembelajaran: WAJIB merinci langkah pembelajaran (Pendahuluan, Kegiatan Inti, Penutup + estimasi menit) untuk SETIAP PERTEMUAN sesuai jumlah subMaterials / alokasi JP bab tersebut (gunakan header jelas "=== PERTEMUAN 1: ... ===", dst.).
3. bahanBacaan: WAJIB merujuk judul buku "${bookTitle}" dan nomor halaman (${chapters[0]?.pageRange || 'sesuai bab'}) beserta ringkasan bahan bacaan guru dan siswa.
4. asesmen: rinci Asesmen Diagnostik, Asesmen Formatif, dan Asesmen Sumatif beserta kriteria penskoran.
5. glosarium: tulis 3-6 istilah penting dari bab tersebut beserta artinya.
6. daftarPustaka: sertakan buku sumber "${bookTitle}" dan referensi pendukung yang relevan.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: [{ text: prompt }],
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: modulBatchSchema,
      },
    });

    const rawText = response.text || '';
    const parsed = parseJsonFromModel<{
      modules?: Array<Partial<ModulAjarDraftOutput> & { chapterIndex?: number }>;
    }>(rawText);

    const byIndex = new Map<number, Partial<ModulAjarDraftOutput>>();
    (parsed.modules || []).forEach((m, arrIdx) => {
      const idx =
        typeof m.chapterIndex === 'number' && Number.isInteger(m.chapterIndex)
          ? m.chapterIndex
          : arrIdx;
      byIndex.set(idx, m);
    });

    return chapters.map((ch, idx) => {
      const fallback = buildDeterministicModulAjarFallback(ch, subject, gradeLevel, bookTitle);
      return sanitizeModulAjarDraft(byIndex.get(idx), fallback);
    });
  }

  async function enrichTextbookWithLkpdsAndModuls(
    ai: GoogleGenAI,
    analyzed: AnalyzedTextbookResponse,
    extraContext = ''
  ): Promise<AnalyzedTextbookResponse> {
    const CHUNK_SIZE = 4;
    const enrichedChapters = [...analyzed.chapters];

    for (let i = 0; i < enrichedChapters.length; i += CHUNK_SIZE) {
      const slice = enrichedChapters.slice(i, i + CHUNK_SIZE);
      const [lkpdRes, modulRes] = await Promise.allSettled([
        generateLkpdsBatchWithAi(ai, {
          bookTitle: analyzed.bookTitle,
          subject: analyzed.detectedSubject,
          gradeLevel: analyzed.detectedGradeLevel,
          chapters: slice,
          extraContext,
        }),
        generateModulAjarsBatchWithAi(ai, {
          bookTitle: analyzed.bookTitle,
          subject: analyzed.detectedSubject,
          gradeLevel: analyzed.detectedGradeLevel,
          chapters: slice,
          extraContext,
        }),
      ]);

      const generatedLkpds =
        lkpdRes.status === 'fulfilled'
          ? lkpdRes.value
          : slice.map((ch) =>
              buildDeterministicLkpdFallback(ch, analyzed.detectedSubject, analyzed.detectedGradeLevel)
            );
      const generatedModuls =
        modulRes.status === 'fulfilled'
          ? modulRes.value
          : slice.map((ch) =>
              buildDeterministicModulAjarFallback(
                ch,
                analyzed.detectedSubject,
                analyzed.detectedGradeLevel,
                analyzed.bookTitle
              )
            );

      slice.forEach((ch, idx) => {
        enrichedChapters[i + idx] = {
          ...ch,
          lkpd:
            generatedLkpds[idx] ||
            buildDeterministicLkpdFallback(ch, analyzed.detectedSubject, analyzed.detectedGradeLevel),
          modulAjar:
            generatedModuls[idx] ||
            buildDeterministicModulAjarFallback(
              ch,
              analyzed.detectedSubject,
              analyzed.detectedGradeLevel,
              analyzed.bookTitle
            ),
        };
      });
    }

    return {
      ...analyzed,
      chapters: enrichedChapters,
    };
  }

  interface StoredTextbookMeta {
    fileName: string;
    mimeType: string;
    fileKind: DetectedFileKind;
    extractedText?: string;
  }

  const readTextbookMeta = (uid: string, bookId: string): StoredTextbookMeta | null => {
    const metaPath = resolveSafeTextbookPath(uid, bookId, '.meta.json');
    if (!metaPath || !fs.existsSync(metaPath)) return null;
    try {
      return JSON.parse(fs.readFileSync(metaPath, 'utf8')) as StoredTextbookMeta;
    } catch {
      return null;
    }
  };

  const writeTextbookMeta = (uid: string, bookId: string, meta: StoredTextbookMeta): void => {
    const metaPath = resolveSafeTextbookPath(uid, bookId, '.meta.json');
    if (!metaPath) return;
    fs.mkdirSync(path.dirname(metaPath), { recursive: true });
    fs.writeFileSync(metaPath, JSON.stringify(meta));
  };

  const resolveExistingTextbookFile = (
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

  async function analyzeStoredTextbookDocument(params: {
    apiKey: string;
    uid: string;
    bookId: string;
    filePath: string;
    fileName: string;
    mimeType?: string;
    fileSizeBytes: number;
    subjectHint: string;
    gradeHint: string;
    numPages?: number;
    outlineTitles?: string[];
    extractedTextFallback?: string;
    pageImages?: Array<{ pageNum?: number; base64Jpeg: string }>;
  }): Promise<AnalyzedTextbookResponse> {
    const {
      apiKey,
      uid,
      bookId,
      filePath,
      fileName,
      mimeType = '',
      fileSizeBytes,
      subjectHint,
      gradeHint,
      numPages,
      outlineTitles = [],
      extractedTextFallback = '',
      pageImages = [],
    } = params;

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

    const lowerSubj = subjectHint.toLowerCase();
    const isAlQuranOnly =
      (lowerSubj.includes("al-qur'an") || lowerSubj.includes('al-quran') || lowerSubj.includes('alquran')) &&
      !lowerSubj.includes('budi pekerti');

    const outlineContext =
      outlineTitles.length > 0
        ? `\nDaftar Isi / Bookmark terdeteksi dari struktur dokumen (${numPages || '?'} halaman):\n${outlineTitles.slice(0, 100).join('\n')}\n`
        : numPages
          ? `\nTotal halaman dokumen: ${numPages} halaman.\n`
          : '';

    const basePromptText = `Anda adalah asisten penyusun perangkat ajar SMP di Indonesia yang sangat cermat dalam membaca keseluruhan Buku Ajar / Bahan Ajar / Silabus / Modul / Catatan Mengajar (baik berformat PDF, Word, Excel, PowerPoint, Teks, maupun Foto/Scan halaman buku).

Tugas Anda:
Baca SELURUH isi dokumen terlampir secara menyeluruh dan cermat dari awal sampai akhir (judul, daftar isi, peta konsep, KD/CP, indikator/tujuan pembelajaran, sub-materi, serta nomor halaman/slide jika ada), lalu ekstrak struktur kurikulum lengkap ke dalam JSON.

Petunjuk konteks:
- Nama file: "${fileName}"
- Mata pelajaran dipilih: "${subjectHint}"
- Perkiraan jenjang kelas: "${gradeHint === 'auto' ? 'deteksi otomatis dari dokumen (7, 8, atau 9)' : `Kelas ${gradeHint}`}"${outlineContext}

Aturan wajib ekstraksi:
1. Ekstrak SEMUA bab / unit / topik / modul pembelajaran yang ada dalam dokumen secara berurutan dari awal hingga akhir (maksimal 60 bab). Jangan melewatkan bab di pertengahan atau akhir dokumen.
2. Tentukan semester ("Ganjil" untuk bab-bab semester 1, "Genap" untuk bab-bab semester 2).
3. Untuk elementPai:
   ${
     isAlQuranOnly
       ? '- Karena mata pelajaran ini adalah Pendidikan Al-Qur\'an (bukan Budi Pekerti), SELALU isi elementPai dengan "Umum".'
       : '- Pilih elementPai paling tepat dari: "Al-Qur\'an dan Hadis", "Akidah", "Akhlak", "Fikih", "Sejarah Peradaban Islam", atau "Umum" jika materi bukan PAI & Budi Pekerti.'
   }
4. Untuk setiap bab/topik isi SEMUA kolom secara padat, cermat, dan TIDAK BOLEH kosong:
   - kdCode: nomor bab, nomor slide, atau kode KD/TP (mis. "Bab 1" atau "3.1 / 4.1")
   - topicTitle: judul materi pokok / bab yang lengkap
   - competencyBasic: rumusan Kompetensi Dasar (KD) atau Capaian Pembelajaran (CP) bab tersebut
   - indicators: daftar 2–5 poin Indikator Pencapaian Kompetensi (IPK) / Tujuan Pembelajaran bernomor, dipisah per baris (\\n)
   - subMaterials: ringkasan poin sub-bab materi ajar yang dibahas di bab tersebut, dipisah per baris (\\n)
   - pageRange: nomor halaman/slide awal-akhir materi (mis. "Hal. 1-24" atau "Slide 1-8")
   - allocationJp: perkiraan alokasi jam pelajaran (bilangan bulat 2 sampai 24)`;

    const conciseRescuePrompt = `${basePromptText}

INSTRUKSI RINGKAS (WAJIB): Dokumen ini cukup panjang. Tulis deskripsi setiap bab secara ringkas dan padat agar seluruh daftar bab selesai tanpa terpotong JSON:
- Maksimal 25 bab utama yang paling representatif.
- Setiap competencyBasic maksimal 1 kalimat singkat.
- Setiap indicators dan subMaterials maksimal 2–3 baris pendek.`;

    const textbookSchema = {
      type: Type.OBJECT,
      properties: {
        bookTitle: { type: Type.STRING },
        authorOrPublisher: { type: Type.STRING },
        detectedGradeLevel: { type: Type.STRING, enum: ['7', '8', '9'] },
        bookSummary: { type: Type.STRING },
        chapters: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              kdCode: { type: Type.STRING },
              topicTitle: { type: Type.STRING },
              semester: { type: Type.STRING, enum: ['Ganjil', 'Genap'] },
              elementPai: {
                type: Type.STRING,
                enum: [...ALLOWED_PAI_ELEMENTS],
              },
              competencyBasic: { type: Type.STRING },
              indicators: { type: Type.STRING },
              subMaterials: { type: Type.STRING },
              pageRange: { type: Type.STRING },
              allocationJp: { type: Type.INTEGER },
            },
            required: [
              'topicTitle',
              'semester',
              'elementPai',
              'competencyBasic',
              'indicators',
              'allocationJp',
            ],
          },
        },
      },
      required: ['bookTitle', 'detectedGradeLevel', 'chapters'],
    };

    const sanitizeBookResult = (rawText: string): AnalyzedTextbookResponse | null => {
      if (!rawText.trim()) return null;
      type ParsedShape = {
        bookTitle?: string;
        authorOrPublisher?: string;
        detectedGradeLevel?: string;
        bookSummary?: string;
        chapters?: Array<{
          kdCode?: string;
          topicTitle?: string;
          semester?: string;
          elementPai?: string;
          competencyBasic?: string;
          indicators?: string;
          subMaterials?: string;
          pageRange?: string;
          allocationJp?: number;
        }>;
      };
      let parsed: ParsedShape;
      try {
        parsed = parseJsonFromModel<ParsedShape>(rawText);
      } catch (jsonErr) {
        const salvaged = salvageTruncatedBookJson(rawText);
        if (!salvaged) {
          throw jsonErr;
        }
        parsed = salvaged as ParsedShape;
      }

      const rawChapters = Array.isArray(parsed.chapters) ? parsed.chapters : [];
      const cleanChapters: TextbookChapterOutput[] = [];

      rawChapters.forEach((ch, idx) => {
        if (!ch || typeof ch.topicTitle !== 'string') return;
        const cleanTitle = ch.topicTitle.replace(/\s+/g, ' ').trim().slice(0, 160);
        if (!cleanTitle) return;

        const sem: 'Ganjil' | 'Genap' =
          ch.semester === 'Genap'
            ? 'Genap'
            : ch.semester === 'Ganjil'
              ? 'Ganjil'
              : idx < Math.ceil(rawChapters.length / 2)
                ? 'Ganjil'
                : 'Genap';

        const el: (typeof ALLOWED_PAI_ELEMENTS)[number] = isAlQuranOnly
          ? 'Umum'
          : (ALLOWED_PAI_ELEMENTS as readonly string[]).includes(ch.elementPai || '')
            ? (ch.elementPai as (typeof ALLOWED_PAI_ELEMENTS)[number])
            : "Al-Qur'an dan Hadis";

        const jpNum = Number(ch.allocationJp);
        const allocationJp = Number.isFinite(jpNum)
          ? Math.max(1, Math.min(60, Math.round(jpNum)))
          : 6;

        const cleanKd = String(ch.kdCode || '').trim().slice(0, 30) || `Bab ${idx + 1}`;
        const cleanKdDesc =
          String(ch.competencyBasic || '').trim().slice(0, 800) ||
          `Memahami dan menerapkan materi ${cleanTitle}.`;
        const cleanIndicators =
          String(ch.indicators || '').trim().slice(0, 1500) ||
          `1. Menjelaskan konsep utama ${cleanTitle}.\n2. Mempraktikkan nilai dan keterampilan pada materi ${cleanTitle}.`;
        const cleanSubMaterials = String(ch.subMaterials || '').trim().slice(0, 1500);
        const cleanPageRange = String(ch.pageRange || '').trim().slice(0, 40);

        cleanChapters.push({
          kdCode: cleanKd,
          topicTitle: cleanTitle,
          semester: sem,
          elementPai: el,
          competencyBasic: cleanKdDesc,
          indicators: cleanIndicators,
          subMaterials: cleanSubMaterials,
          pageRange: cleanPageRange,
          allocationJp,
        });
      });

      if (cleanChapters.length === 0) return null;

      const resolvedGrade: '7' | '8' | '9' =
        gradeHint === '7' || gradeHint === '8' || gradeHint === '9'
          ? gradeHint
          : parsed.detectedGradeLevel === '8' || parsed.detectedGradeLevel === '9'
            ? parsed.detectedGradeLevel
            : '7';

      const baseFileName = fileName.replace(/\.[a-z0-9]{1,8}$/i, '').slice(0, 160);
      const cleanTitle =
        String(parsed.bookTitle || '').trim().slice(0, 160) ||
        baseFileName ||
        'Buku Ajar';

      return {
        bookTitle: cleanTitle,
        authorOrPublisher: String(parsed.authorOrPublisher || '').trim().slice(0, 140),
        detectedGradeLevel: resolvedGrade,
        detectedSubject: subjectHint,
        bookSummary: String(parsed.bookSummary || '').trim().slice(0, 800),
        fileSizeBytes,
        chapters: cleanChapters.slice(0, 60),
      };
    };

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    type BookPart =
      | { text: string }
      | { inlineData: { mimeType: string; data: string } }
      | { fileData: { fileUri: string; mimeType: string } };

    const runBookModel = async (
      parts: BookPart[],
      level: ThinkingLevel
    ): Promise<AnalyzedTextbookResponse | null> => {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: parts,
        config: {
          thinkingConfig: { thinkingLevel: level },
          responseMimeType: 'application/json',
          responseSchema: textbookSchema,
        },
      });
      return sanitizeBookResult(response.text || '');
    };

    let uploadedRemoteName: string | undefined;
    let uploadedFileUri: string | undefined;
    let primaryErr: unknown = null;

    let analyzedResult: AnalyzedTextbookResponse | null = null;

    try {
      // Tahap 1: Pembacaan Cermat Primer (ThinkingLevel.MEDIUM)
      if (detected.kind === 'pdf') {
        try {
          const uploaded = await uploadAndWaitForGeminiPdf(ai, filePath, fileName);
          uploadedRemoteName = uploaded.remoteName;
          uploadedFileUri = uploaded.fileUri;

          const primaryParts: BookPart[] = [
            { text: basePromptText },
            { fileData: { fileUri: uploaded.fileUri, mimeType: 'application/pdf' } },
          ];
          if (extractedTextFallback) {
            primaryParts.push({
              text: `Teks tambahan / Daftar Isi terdeteksi untuk referensi silang:\n${extractedTextFallback.slice(0, 40000)}`,
            });
          }

          const res1 = await runBookModel(primaryParts, ThinkingLevel.MEDIUM);
          if (res1 && res1.chapters.length > 0) {
            analyzedResult = res1;
          }
        } catch (err) {
          primaryErr = err;
          console.warn('[Textbook PDF] Tahap 1 gagal, lanjut ke tahap 2:', err);
        }
      } else if (detected.kind === 'image') {
        const imgBuf = fs.readFileSync(filePath);
        const imgParts: BookPart[] = [
          { text: basePromptText },
          {
            inlineData: {
              mimeType: detected.normalizedMime,
              data: imgBuf.toString('base64'),
            },
          },
        ];
        try {
          const res1 = await runBookModel(imgParts, ThinkingLevel.MEDIUM);
          if (res1 && res1.chapters.length > 0) analyzedResult = res1;
        } catch (err) {
          primaryErr = err;
        }
        if (!analyzedResult) {
          const res2 = await runBookModel(
            [
              { text: conciseRescuePrompt },
              imgParts[1],
            ],
            ThinkingLevel.LOW
          );
          if (res2 && res2.chapters.length > 0) analyzedResult = res2;
        }
      } else {
        // Word, Excel, PowerPoint, Text, CSV, Markdown, HTML
        const docTextSlice = extractedOfficeOrText.slice(0, 150000);
        try {
          const res1 = await runBookModel(
            [
              { text: basePromptText },
              { text: `Isi lengkap dokumen "${fileName}":\n\n${docTextSlice}` },
            ],
            ThinkingLevel.MEDIUM
          );
          if (res1 && res1.chapters.length > 0) analyzedResult = res1;
        } catch (err) {
          primaryErr = err;
        }
        if (!analyzedResult) {
          const res2 = await runBookModel(
            [
              { text: conciseRescuePrompt },
              { text: `Isi dokumen "${fileName}":\n\n${docTextSlice.slice(0, 120000)}` },
            ],
            ThinkingLevel.LOW
          );
          if (res2 && res2.chapters.length > 0) analyzedResult = res2;
        }
      }

      // Tahap 2 khusus PDF: Fallback teks PDF.js + gambar halaman hasil render (untuk PDF scan / terproteksi / besar)
      if (!analyzedResult && detected.kind === 'pdf' && (extractedTextFallback || pageImages.length > 0)) {
        const fallbackParts: BookPart[] = [{ text: basePromptText }];
        if (extractedTextFallback) {
          fallbackParts.push({
            text: `Berikut adalah daftar isi dan teks lengkap halaman buku yang diekstrak dari PDF "${fileName}":\n\n${extractedTextFallback.slice(0, 145000)}`,
          });
        }
        pageImages.slice(0, 16).forEach((img) => {
          fallbackParts.push({
            text: `Gambar pindaian Halaman ${img.pageNum || ''} buku "${fileName}":`,
          });
          fallbackParts.push({
            inlineData: {
              mimeType: 'image/jpeg',
              data: img.base64Jpeg,
            },
          });
        });

        try {
          const res2 = await runBookModel(fallbackParts, ThinkingLevel.LOW);
          if (res2 && res2.chapters.length > 0) analyzedResult = res2;
        } catch (err2) {
          primaryErr = primaryErr || err2;
          console.warn('[Textbook PDF] Tahap 2 gagal, mencoba tahap penyelamatan ringkas:', err2);
        }

        // Tahap 3 (Rescue ringkas) apabila JSON terpotong karena buku sangat tebal
        if (!analyzedResult) {
          const rescueParts: BookPart[] = [
            { text: conciseRescuePrompt },
            ...fallbackParts.slice(1),
          ];
          const res3 = await runBookModel(rescueParts, ThinkingLevel.LOW);
          if (res3 && res3.chapters.length > 0) analyzedResult = res3;
        }
      } else if (!analyzedResult && detected.kind === 'pdf' && uploadedFileUri) {
        // Tahap 3 dengan fileUri yang sama tapi prompt ringkas & ThinkingLevel.LOW
        const res3 = await runBookModel(
          [
            { text: conciseRescuePrompt },
            { fileData: { fileUri: uploadedFileUri, mimeType: 'application/pdf' } },
          ],
          ThinkingLevel.LOW
        );
        if (res3 && res3.chapters.length > 0) analyzedResult = res3;
      }

      if (!analyzedResult || analyzedResult.chapters.length === 0) {
        if (primaryErr) throw primaryErr;
        throw new Error(
          'Tidak ditemukan daftar bab atau materi yang dapat diekstrak dari dokumen ini. Pastikan file berisi daftar materi, bab, atau foto halaman yang jelas terbaca.'
        );
      }

      return await enrichTextbookWithLkpdsAndModuls(
        ai,
        analyzedResult,
        extractedTextFallback || extractedOfficeOrText
      );
    } finally {
      if (uploadedRemoteName) {
        await ai.files.delete({ name: uploadedRemoteName }).catch(() => undefined);
      }
    }
  }

  // Chunked upload untuk semua jenis file (hingga 45 MB) agar aman dari batas payload proxy
  app.post(
    '/api/textbooks/upload-chunk',
    express.raw({ type: () => true, limit: '8mb' }),
    async (req: Request, res: Response) => {
      const uid = await verifyBearerUid(req, res);
      if (!uid) return;

      const bookId = decodeHeaderStr(req.headers['x-book-id'], '', 120);
      const originalFileName = decodeHeaderStr(req.headers['x-file-name'], 'dokumen.pdf', 180);
      const rawMimeType = decodeHeaderStr(req.headers['x-mime-type'], '', 120);
      const chunkIndex = Number(req.headers['x-chunk-index']);
      const totalChunks = Number(req.headers['x-total-chunks']);

      if (
        !Number.isInteger(chunkIndex) ||
        !Number.isInteger(totalChunks) ||
        chunkIndex < 0 ||
        totalChunks < 1 ||
        totalChunks > 40 ||
        chunkIndex >= totalChunks
      ) {
        res.status(400).json({ error: 'Parameter potongan unggahan tidak valid.' });
        return;
      }

      const partPath = resolveSafeTextbookPath(uid, bookId, '.part');
      const finalBinPath = resolveSafeTextbookPath(uid, bookId, '.bin');
      if (!partPath || !finalBinPath) {
        res.status(400).json({ error: 'ID buku tidak valid.' });
        return;
      }

      const chunkBuf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (chunkBuf.length === 0) {
        res.status(400).json({ error: 'Potongan file kosong.' });
        return;
      }

      try {
        fs.mkdirSync(path.dirname(partPath), { recursive: true });
        if (chunkIndex === 0) {
          fs.writeFileSync(partPath, chunkBuf);
        } else {
          if (!fs.existsSync(partPath)) {
            res.status(400).json({ error: 'Urutan unggahan tidak ditemukan. Silakan ulangi unggah.' });
            return;
          }
          const currentSize = fs.statSync(partPath).size;
          if (currentSize + chunkBuf.length > MAX_TEXTBOOK_BYTES) {
            fs.unlinkSync(partPath);
            res.status(400).json({ error: 'Ukuran file buku ajar melebihi batas 45 MB.' });
            return;
          }
          fs.appendFileSync(partPath, chunkBuf);
        }

        const totalBytes = fs.statSync(partPath).size;
        if (chunkIndex === totalChunks - 1) {
          const headFd = fs.openSync(partPath, 'r');
          const headBuf = Buffer.alloc(Math.min(1024, totalBytes));
          fs.readSync(headFd, headBuf, 0, headBuf.length, 0);
          fs.closeSync(headFd);

          const detected = detectDocumentFormat(originalFileName, rawMimeType, headBuf);
          if (detected.kind === 'unsupported') {
            fs.unlinkSync(partPath);
            res.status(400).json({
              error:
                'Format file belum didukung. Gunakan PDF, foto/gambar (PNG/JPG/WEBP), Word (.docx), Excel (.xlsx), PowerPoint (.pptx), HTML, CSV, atau TXT.',
            });
            return;
          }

          if (path.extname(originalFileName).toLowerCase() === '.pdf' && !hasPdfSignature(headBuf)) {
            fs.unlinkSync(partPath);
            res.status(400).json({ error: 'File yang diunggah bukan dokumen PDF yang valid.' });
            return;
          }

          fs.renameSync(partPath, finalBinPath);
          writeTextbookMeta(uid, bookId, {
            fileName: originalFileName,
            mimeType: detected.normalizedMime,
            fileKind: detected.kind,
          });
        }

        res.json({ ok: true, chunkIndex, uploadedBytes: totalBytes });
      } catch (err) {
        console.error('[upload-chunk]', err);
        res.status(500).json({ error: 'Gagal menyimpan potongan file di server.' });
      }
    }
  );

  app.post('/api/textbooks/analyze', async (req: Request, res: Response) => {
    const uid = await verifyBearerUid(req, res);
    if (!uid) return;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({ error: 'Layanan pembaca buku ajar belum dikonfigurasi pada server.' });
      return;
    }

    const body = req.body as {
      bookId?: unknown;
      fileName?: unknown;
      mimeType?: unknown;
      subject?: unknown;
      gradeLevel?: unknown;
      numPages?: unknown;
      outlineTitles?: unknown;
      extractedTextFallback?: unknown;
      pageImages?: unknown;
    };

    const bookId = typeof body.bookId === 'string' ? body.bookId.trim().slice(0, 120) : '';
    const fileName =
      typeof body.fileName === 'string' && body.fileName.trim()
        ? body.fileName.trim().slice(0, 180)
        : 'buku-ajar.pdf';
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
    const subjectHint =
      typeof body.subject === 'string' && body.subject.trim()
        ? body.subject.trim().slice(0, 100)
        : "Pendidikan Al-Qur'an dan Budi Pekerti";
    const gradeHint =
      typeof body.gradeLevel === 'string' ? body.gradeLevel.trim().slice(0, 10) : 'auto';
    const numPages =
      typeof body.numPages === 'number' && Number.isFinite(body.numPages) ? body.numPages : undefined;
    const outlineTitles = Array.isArray(body.outlineTitles)
      ? body.outlineTitles.filter((x): x is string => typeof x === 'string').slice(0, 120)
      : [];
    const extractedTextFallback =
      typeof body.extractedTextFallback === 'string'
        ? body.extractedTextFallback.trim().slice(0, 150000)
        : '';
    const pageImages = Array.isArray(body.pageImages)
      ? body.pageImages
          .filter(
            (img): img is { pageNum?: number; base64Jpeg: string } =>
              Boolean(
                img &&
                  typeof img === 'object' &&
                  typeof (img as { base64Jpeg?: unknown }).base64Jpeg === 'string' &&
                  (img as { base64Jpeg: string }).base64Jpeg.length > 0
              )
          )
          .slice(0, 16)
      : [];

    const existing = resolveExistingTextbookFile(uid, bookId);
    if (!existing) {
      res.status(404).json({ error: 'File dokumen tidak ditemukan di server. Silakan unggah ulang.' });
      return;
    }

    const fileSizeBytes = fs.statSync(existing.filePath).size;

    try {
      const result = await analyzeStoredTextbookDocument({
        apiKey,
        uid,
        bookId,
        filePath: existing.filePath,
        fileName,
        mimeType,
        fileSizeBytes,
        subjectHint,
        gradeHint,
        numPages,
        outlineTitles,
        extractedTextFallback,
        pageImages,
      });
      res.json(result);
    } catch (err) {
      const mapped = mapPdfErrorToHttp(
        err,
        'Terjadi kendala saat membaca file dokumen. Pastikan file utuh dan tidak terkunci kata sandi.'
      );
      res.status(mapped.status).json({ error: mapped.error });
    }
  });

  app.post(
    '/api/textbooks/upload',
    express.raw({ type: () => true, limit: '30mb' }),
    async (req: Request, res: Response) => {
      const uid = await verifyBearerUid(req, res);
      if (!uid) return;

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({ error: 'Layanan pembaca buku ajar belum dikonfigurasi pada server.' });
        return;
      }

      const bookId = decodeHeaderStr(req.headers['x-book-id'], '', 120);
      const fileName = decodeHeaderStr(req.headers['x-file-name'], 'buku-ajar.pdf', 180);
      const mimeType = decodeHeaderStr(req.headers['x-mime-type'], '', 120);
      const subjectHint = decodeHeaderStr(req.headers['x-subject'], "Pendidikan Al-Qur'an dan Budi Pekerti", 100);
      const gradeHint = decodeHeaderStr(req.headers['x-grade-level'], 'auto', 10);

      const filePath = resolveSafeTextbookPath(uid, bookId, '.bin');
      if (!filePath) {
        res.status(400).json({ error: 'ID buku tidak valid.' });
        return;
      }

      const fileBuffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (fileBuffer.length === 0 || fileBuffer.length > MAX_TEXTBOOK_BYTES) {
        res.status(400).json({ error: 'Ukuran file harus antara 1 byte hingga 45 MB.' });
        return;
      }

      const detected = detectDocumentFormat(fileName, mimeType, fileBuffer);
      if (detected.kind === 'unsupported') {
        res.status(400).json({ error: 'Format file belum didukung.' });
        return;
      }

      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, fileBuffer);

      try {
        const result = await analyzeStoredTextbookDocument({
          apiKey,
          uid,
          bookId,
          filePath,
          fileName,
          mimeType: detected.normalizedMime,
          fileSizeBytes: fileBuffer.length,
          subjectHint,
          gradeHint,
        });
        res.json(result);
      } catch (err) {
        const mapped = mapPdfErrorToHttp(
          err,
          'Terjadi kendala saat membaca dokumen buku ajar. Pastikan file tidak rusak atau terkunci sandi.'
        );
        res.status(mapped.status).json({ error: mapped.error });
      }
    }
  );

  app.post(
    '/api/textbooks/:bookId/reattach',
    express.raw({ type: () => true, limit: '30mb' }),
    async (req: Request, res: Response) => {
      const uid = await verifyBearerUid(req, res);
      if (!uid) return;
      const bookId = String(req.params.bookId || '');
      const fileName = decodeHeaderStr(req.headers['x-file-name'], `${bookId}.pdf`, 180);
      const mimeType = decodeHeaderStr(req.headers['x-mime-type'], '', 120);
      const filePath = resolveSafeTextbookPath(uid, bookId, '.bin');
      if (!filePath) {
        res.status(400).json({ error: 'ID buku tidak valid.' });
        return;
      }
      const fileBuffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      const detected = detectDocumentFormat(fileName, mimeType, fileBuffer);
      if (
        fileBuffer.length === 0 ||
        fileBuffer.length > MAX_TEXTBOOK_BYTES ||
        detected.kind === 'unsupported'
      ) {
        res.status(400).json({ error: 'File harus berupa format yang didukung dan maksimal 45 MB.' });
        return;
      }
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, fileBuffer);
      writeTextbookMeta(uid, bookId, {
        fileName,
        mimeType: detected.normalizedMime,
        fileKind: detected.kind,
      });
      res.json({ ok: true, fileSizeBytes: fileBuffer.length });
    }
  );

  app.get('/api/textbooks/:bookId/file', async (req: Request, res: Response) => {
    const uid = await verifyBearerUid(req, res);
    if (!uid) return;
    const bookId = String(req.params.bookId || '');
    const existing = resolveExistingTextbookFile(uid, bookId);
    if (!existing) {
      if (!resolveSafeTextbookPath(uid, bookId, '.bin')) {
        res.status(400).json({ error: 'ID buku tidak valid.' });
        return;
      }
      res.status(404).json({
        error: 'File buku belum tersimpan di server saat ini. Anda dapat melampirkan ulang file atau membukanya dari salinan perangkat ini.',
      });
      return;
    }

    const meta = readTextbookMeta(uid, bookId);
    const mimeType = meta?.mimeType || 'application/pdf';
    const downloadName = (meta?.fileName || `${bookId}.pdf`).replace(/["\r\n]/g, '_');

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${downloadName}"`);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    fs.createReadStream(existing.filePath).pipe(res);
  });

  app.get('/api/textbooks/:bookId/text', async (req: Request, res: Response) => {
    const uid = await verifyBearerUid(req, res);
    if (!uid) return;
    const bookId = String(req.params.bookId || '');
    if (!resolveSafeTextbookPath(uid, bookId, '.bin')) {
      res.status(400).json({ error: 'ID buku tidak valid.' });
      return;
    }

    const meta = readTextbookMeta(uid, bookId);
    if (meta?.extractedText) {
      res.json({
        fileName: meta.fileName,
        mimeType: meta.mimeType,
        fileKind: meta.fileKind,
        text: meta.extractedText,
      });
      return;
    }

    const existing = resolveExistingTextbookFile(uid, bookId);
    if (!existing) {
      res.status(404).json({ error: 'Teks dokumen tidak ditemukan.' });
      return;
    }

    const fileName = meta?.fileName || `${bookId}.pdf`;
    const headBuf = fs.readFileSync(existing.filePath);
    const detected = detectDocumentFormat(fileName, meta?.mimeType || '', headBuf);
    try {
      const extracted = await extractReadableTextByKind(headBuf, detected.kind, detected.ext);
      res.json({
        fileName,
        mimeType: detected.normalizedMime,
        fileKind: detected.kind,
        text: extracted,
      });
    } catch {
      res.json({
        fileName,
        mimeType: detected.normalizedMime,
        fileKind: detected.kind,
        text: '',
      });
    }
  });

  app.delete('/api/textbooks/:bookId', async (req: Request, res: Response) => {
    const uid = await verifyBearerUid(req, res);
    if (!uid) return;
    const bookId = String(req.params.bookId || '');
    const binPath = resolveSafeTextbookPath(uid, bookId, '.bin');
    const pdfPath = resolveSafeTextbookPath(uid, bookId, '.pdf');
    const metaPath = resolveSafeTextbookPath(uid, bookId, '.meta.json');
    const partPath = resolveSafeTextbookPath(uid, bookId, '.part');
    if (!binPath) {
      res.status(400).json({ error: 'ID buku tidak valid.' });
      return;
    }
    [binPath, pdfPath, metaPath, partPath].forEach((p) => {
      if (p && fs.existsSync(p)) fs.unlinkSync(p);
    });
    res.json({ ok: true });
  });

  app.post('/api/lkpd/generate', async (req: Request, res: Response) => {
    const uid = await verifyBearerUid(req, res);
    if (!uid) return;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({ error: 'Layanan pembuat LKPD belum dikonfigurasi pada server.' });
      return;
    }

    const body = req.body as {
      subject?: unknown;
      gradeLevel?: unknown;
      semester?: unknown;
      elementPai?: unknown;
      kdCode?: unknown;
      topicTitle?: unknown;
      competencyBasic?: unknown;
      indicators?: unknown;
      subMaterials?: unknown;
      allocationJp?: unknown;
      pageRange?: unknown;
      bookId?: unknown;
    };

    const topicTitle = typeof body.topicTitle === 'string' ? body.topicTitle.trim().slice(0, 160) : '';
    const competencyBasic =
      typeof body.competencyBasic === 'string' ? body.competencyBasic.trim().slice(0, 800) : '';
    const indicators =
      typeof body.indicators === 'string' ? body.indicators.trim().slice(0, 1500) : '';

    if (!topicTitle) {
      res.status(400).json({ error: 'Judul materi pokok wajib diisi untuk membuat LKPD.' });
      return;
    }

    const subject =
      typeof body.subject === 'string' && body.subject.trim()
        ? body.subject.trim().slice(0, 100)
        : "Pendidikan Al-Qur'an dan Budi Pekerti";
    const gradeLevel =
      body.gradeLevel === '8' || body.gradeLevel === '9' ? body.gradeLevel : '7';
    const semester: 'Ganjil' | 'Genap' = body.semester === 'Genap' ? 'Genap' : 'Ganjil';
    const elementPai = (ALLOWED_PAI_ELEMENTS as readonly string[]).includes(String(body.elementPai || ''))
      ? (body.elementPai as (typeof ALLOWED_PAI_ELEMENTS)[number])
      : 'Umum';
    const kdCode = typeof body.kdCode === 'string' ? body.kdCode.trim().slice(0, 30) : '';
    const subMaterials =
      typeof body.subMaterials === 'string' ? body.subMaterials.trim().slice(0, 1500) : '';
    const pageRange = typeof body.pageRange === 'string' ? body.pageRange.trim().slice(0, 40) : '';
    const allocationJp =
      typeof body.allocationJp === 'number' && Number.isFinite(body.allocationJp)
        ? Math.max(1, Math.min(60, Math.round(body.allocationJp)))
        : 6;
    const bookId = typeof body.bookId === 'string' ? body.bookId.trim().slice(0, 120) : '';

    let extraContext = '';
    if (bookId) {
      const meta = readTextbookMeta(uid, bookId);
      if (meta?.extractedText) {
        const text = meta.extractedText;
        const lowerText = text.toLowerCase();
        const searchKeyword = topicTitle.split(/\s+/).slice(0, 3).join(' ').toLowerCase();
        const matchIdx = searchKeyword ? lowerText.indexOf(searchKeyword) : -1;
        if (matchIdx >= 0) {
          extraContext = text.slice(Math.max(0, matchIdx - 600), matchIdx + 7000);
        } else {
          extraContext = text.slice(0, 7000);
        }
      }
    }

    const chapterObj: TextbookChapterOutput = {
      kdCode: kdCode || 'KD',
      topicTitle,
      semester,
      elementPai,
      competencyBasic: competencyBasic || `Memahami dan menerapkan materi ${topicTitle}.`,
      indicators: indicators || `1. Memahami konsep dan penerapan ${topicTitle}.`,
      subMaterials,
      pageRange,
      allocationJp,
    };

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    try {
      const [generated] = await generateLkpdsBatchWithAi(ai, {
        bookTitle: bookId ? (readTextbookMeta(uid, bookId)?.fileName || topicTitle) : topicTitle,
        subject,
        gradeLevel,
        chapters: [chapterObj],
        extraContext,
      });
      res.json({ lkpd: generated });
    } catch (err) {
      console.warn('[LKPD Generate] Menggunakan fallback setelah error:', err);
      res.json({
        lkpd: buildDeterministicLkpdFallback(chapterObj, subject, gradeLevel),
      });
    }
  });

  app.post('/api/modul-ajar/generate', async (req: Request, res: Response) => {
    const uid = await verifyBearerUid(req, res);
    if (!uid) return;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({ error: 'Layanan pembuat Modul Ajar belum dikonfigurasi pada server.' });
      return;
    }

    const body = req.body as {
      bookId?: unknown;
      bookTitle?: unknown;
      subject?: unknown;
      gradeLevel?: unknown;
      chapters?: unknown;
      semester?: unknown;
      elementPai?: unknown;
      kdCode?: unknown;
      topicTitle?: unknown;
      competencyBasic?: unknown;
      indicators?: unknown;
      subMaterials?: unknown;
      allocationJp?: unknown;
      pageRange?: unknown;
    };

    const subject =
      typeof body.subject === 'string' && body.subject.trim()
        ? body.subject.trim().slice(0, 100)
        : "Pendidikan Al-Qur'an dan Budi Pekerti";
    const gradeLevel =
      body.gradeLevel === '8' || body.gradeLevel === '9' ? body.gradeLevel : '7';
    const bookId = typeof body.bookId === 'string' ? body.bookId.trim().slice(0, 120) : '';
    const storedMeta = bookId ? readTextbookMeta(uid, bookId) : null;
    const bookTitle =
      typeof body.bookTitle === 'string' && body.bookTitle.trim()
        ? body.bookTitle.trim().slice(0, 160)
        : storedMeta?.fileName || 'Buku Ajar Kurikulum Merdeka';

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    // Mode A: Pembuatan massal seluruh bab dari buku ajar
    if (Array.isArray(body.chapters) && body.chapters.length > 0) {
      const sanitizedChapters: TextbookChapterOutput[] = body.chapters
        .slice(0, 30)
        .map((rawCh, idx) => {
          const ch = (rawCh || {}) as Record<string, unknown>;
          const tTitle =
            typeof ch.topicTitle === 'string' && ch.topicTitle.trim()
              ? ch.topicTitle.trim().slice(0, 160)
              : `Materi Bab ${idx + 1}`;
          const el = (ALLOWED_PAI_ELEMENTS as readonly string[]).includes(String(ch.elementPai || ''))
            ? (ch.elementPai as (typeof ALLOWED_PAI_ELEMENTS)[number])
            : 'Umum';
          const sem: 'Ganjil' | 'Genap' = ch.semester === 'Genap' ? 'Genap' : 'Ganjil';
          const jpNum = Number(ch.allocationJp);
          return {
            kdCode: typeof ch.kdCode === 'string' ? ch.kdCode.trim().slice(0, 30) : `Bab ${idx + 1}`,
            topicTitle: tTitle,
            semester: sem,
            elementPai: el,
            competencyBasic:
              typeof ch.competencyBasic === 'string' && ch.competencyBasic.trim()
                ? ch.competencyBasic.trim().slice(0, 800)
                : `Memahami dan menerapkan materi ${tTitle}.`,
            indicators:
              typeof ch.indicators === 'string' && ch.indicators.trim()
                ? ch.indicators.trim().slice(0, 1500)
                : `1. Memahami konsep ${tTitle}.`,
            subMaterials: typeof ch.subMaterials === 'string' ? ch.subMaterials.trim().slice(0, 1500) : '',
            pageRange: typeof ch.pageRange === 'string' ? ch.pageRange.trim().slice(0, 40) : '',
            allocationJp: Number.isFinite(jpNum) ? Math.max(1, Math.min(60, Math.round(jpNum))) : 6,
          };
        });

      const extraText = storedMeta?.extractedText?.slice(0, 9000) || '';
      const out: ModulAjarDraftOutput[] = [];
      const CHUNK = 4;
      for (let i = 0; i < sanitizedChapters.length; i += CHUNK) {
        const slice = sanitizedChapters.slice(i, i + CHUNK);
        try {
          const batchOut = await generateModulAjarsBatchWithAi(ai, {
            bookTitle,
            subject,
            gradeLevel,
            chapters: slice,
            extraContext: extraText,
          });
          out.push(...batchOut);
        } catch (err) {
          console.warn('[Modul Ajar Bulk Generate] Fallback batch:', err);
          out.push(
            ...slice.map((ch) =>
              buildDeterministicModulAjarFallback(ch, subject, gradeLevel, bookTitle)
            )
          );
        }
      }
      res.json({ modulAjars: out });
      return;
    }

    // Mode B: Pembuatan tunggal untuk 1 bab
    const topicTitle = typeof body.topicTitle === 'string' ? body.topicTitle.trim().slice(0, 160) : '';
    if (!topicTitle) {
      res.status(400).json({ error: 'Judul materi pokok wajib diisi untuk menyusun Modul Ajar.' });
      return;
    }

    const semester: 'Ganjil' | 'Genap' = body.semester === 'Genap' ? 'Genap' : 'Ganjil';
    const elementPai = (ALLOWED_PAI_ELEMENTS as readonly string[]).includes(String(body.elementPai || ''))
      ? (body.elementPai as (typeof ALLOWED_PAI_ELEMENTS)[number])
      : 'Umum';
    const kdCode = typeof body.kdCode === 'string' ? body.kdCode.trim().slice(0, 30) : 'Bab';
    const competencyBasic =
      typeof body.competencyBasic === 'string' ? body.competencyBasic.trim().slice(0, 800) : '';
    const indicators =
      typeof body.indicators === 'string' ? body.indicators.trim().slice(0, 1500) : '';
    const subMaterials =
      typeof body.subMaterials === 'string' ? body.subMaterials.trim().slice(0, 1500) : '';
    const pageRange = typeof body.pageRange === 'string' ? body.pageRange.trim().slice(0, 40) : '';
    const allocationJp =
      typeof body.allocationJp === 'number' && Number.isFinite(body.allocationJp)
        ? Math.max(1, Math.min(60, Math.round(body.allocationJp)))
        : 6;

    let extraContext = '';
    if (storedMeta?.extractedText) {
      const text = storedMeta.extractedText;
      const lowerText = text.toLowerCase();
      const searchKeyword = topicTitle.split(/\s+/).slice(0, 3).join(' ').toLowerCase();
      const matchIdx = searchKeyword ? lowerText.indexOf(searchKeyword) : -1;
      extraContext =
        matchIdx >= 0
          ? text.slice(Math.max(0, matchIdx - 600), matchIdx + 8000)
          : text.slice(0, 8000);
    }

    const chapterObj: TextbookChapterOutput = {
      kdCode,
      topicTitle,
      semester,
      elementPai,
      competencyBasic: competencyBasic || `Memahami dan menerapkan materi ${topicTitle}.`,
      indicators: indicators || `1. Memahami konsep dan penerapan ${topicTitle}.`,
      subMaterials,
      pageRange,
      allocationJp,
    };

    try {
      const [generated] = await generateModulAjarsBatchWithAi(ai, {
        bookTitle: bookId ? bookTitle : topicTitle,
        subject,
        gradeLevel,
        chapters: [chapterObj],
        extraContext,
      });
      res.json({ modulAjar: generated });
    } catch (err) {
      console.warn('[Modul Ajar Generate] Menggunakan fallback setelah error:', err);
      res.json({
        modulAjar: buildDeterministicModulAjarFallback(chapterObj, subject, gradeLevel, bookTitle),
      });
    }
  });

  interface ServerAnswerKeyItem {
    number: number;
    answer: string;
    questionType: 'pg' | 'isian' | 'uraian';
  }

  const extractMcqLetter = (rawVal: string): string | null => {
    const trimmed = rawVal.trim();
    if (!trimmed) return null;
    const direct = trimmed.match(/^\(?([A-Ea-e])\)?[\s.):\-/]?$/);
    if (direct) return direct[1].toUpperCase();
    const prefixed = trimmed.match(/^(?:pilihan|opsi|jawaban)?\s*\(?([A-Ea-e])\)?(?:[.)\-:\s]|$)/i);
    if (prefixed) {
      const candidate = prefixed[1].toUpperCase();
      // Only treat as MCQ letter if the string isn't a long Indonesian word starting with A-E
      if (trimmed.length === 1 || /^[\s(]*[A-Ea-e][).:\-\s]/.test(trimmed)) {
        return candidate;
      }
    }
    return null;
  };

  const parseAnswerKeyItemsFromText = (rawText: string): ServerAnswerKeyItem[] => {
    const map = new Map<number, ServerAnswerKeyItem>();
    const normalized = rawText.replace(/\r\n/g, '\n').trim();
    if (!normalized) return [];

    // Coba pola per token ber-nomor (mis: "1.A 2.B 3.C" atau per baris "1. Jawaban")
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
          const letter = extractMcqLetter(ans);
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
  };

  const normalizeExamImageForGemini = async (
    fileBuffer: Buffer,
    normalizedMime: string,
    cleanB64: string
  ): Promise<{ mimeType: string; data: string }> => {
    if (normalizedMime === 'image/heic' || normalizedMime === 'image/heif') {
      try {
        const converted = await heicConvert({
          buffer: fileBuffer,
          format: 'JPEG',
          quality: 0.9,
        });
        return {
          mimeType: 'image/jpeg',
          data: Buffer.from(converted).toString('base64'),
        };
      } catch {
        // Fallback ke dukungan native HEIC/HEIF milik Gemini jika konverter mengalami varian tertentu
        return { mimeType: normalizedMime, data: cleanB64 };
      }
    }

    if (
      normalizedMime === 'image/jpeg' ||
      normalizedMime === 'image/png' ||
      normalizedMime === 'image/webp'
    ) {
      return { mimeType: normalizedMime, data: cleanB64 };
    }

    return { mimeType: normalizedMime, data: cleanB64 };
  };

  app.post('/api/exam-grader/parse-key', async (req: Request, res: Response) => {
    const uid = await verifyBearerUid(req, res);
    if (!uid) return;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({ error: 'Layanan pembaca kunci jawaban AI belum dikonfigurasi pada server.' });
      return;
    }

    const body = req.body as {
      fileName?: unknown;
      mimeType?: unknown;
      dataBase64?: unknown;
      extractedTextFallback?: unknown;
      extractedPageImages?: unknown;
      subject?: unknown;
      examTitle?: unknown;
    };

    const fileName = typeof body.fileName === 'string' ? body.fileName.trim().slice(0, 180) : 'kunci_jawaban';
    const rawMime = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
    const rawB64 = typeof body.dataBase64 === 'string' ? body.dataBase64.trim() : '';
    const cleanB64 = rawB64.replace(/^data:[^;]+;base64,/, '');
    const extractedTextFallback =
      typeof body.extractedTextFallback === 'string'
        ? body.extractedTextFallback.trim().slice(0, MAX_TEXT_CHARS)
        : '';
    const extractedPageImages = Array.isArray(body.extractedPageImages)
      ? body.extractedPageImages
          .filter(
            (img): img is { pageNum?: number; base64Jpeg: string } =>
              Boolean(
                img &&
                  typeof img === 'object' &&
                  typeof (img as { base64Jpeg?: unknown }).base64Jpeg === 'string' &&
                  (img as { base64Jpeg: string }).base64Jpeg.length > 0
              )
          )
          .slice(0, 8)
      : [];

    if (!cleanB64 && !extractedTextFallback && extractedPageImages.length === 0) {
      res.status(400).json({ error: 'File kunci jawaban belum dipilih.' });
      return;
    }

    const fileBuffer = cleanB64 ? Buffer.from(cleanB64, 'base64') : Buffer.alloc(0);
    if (fileBuffer.length > 15 * 1024 * 1024 && !extractedTextFallback && extractedPageImages.length === 0) {
      res.status(400).json({ error: 'Ukuran file kunci jawaban maksimal 15 MB.' });
      return;
    }

    const detected = detectDocumentFormat(fileName, rawMime, fileBuffer);
    let officeOrTextContent = extractedTextFallback;

    if (
      !officeOrTextContent &&
      fileBuffer.length > 0 &&
      (detected.kind === 'docx' ||
        detected.kind === 'xlsx' ||
        detected.kind === 'pptx' ||
        detected.kind === 'text')
    ) {
      try {
        officeOrTextContent = await extractReadableTextByKind(fileBuffer, detected.kind, detected.ext);
      } catch {
        officeOrTextContent = '';
      }
    }

    const subject =
      typeof body.subject === 'string' && body.subject.trim()
        ? body.subject.trim().slice(0, 100)
        : "Pendidikan Al-Qur'an dan Budi Pekerti";
    const examTitleHint =
      typeof body.examTitle === 'string' ? body.examTitle.trim().slice(0, 140) : '';

    const promptParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

    if (detected.kind === 'image' && cleanB64) {
      const normalizedImg = await normalizeExamImageForGemini(fileBuffer, detected.normalizedMime, cleanB64);
      promptParts.push({
        inlineData: {
          mimeType: normalizedImg.mimeType,
          data: normalizedImg.data,
        },
      });
    } else if (detected.kind === 'pdf') {
      if (extractedPageImages.length > 0) {
        extractedPageImages.forEach((img) => {
          promptParts.push({
            inlineData: { mimeType: 'image/jpeg', data: img.base64Jpeg },
          });
        });
      } else if (cleanB64 && fileBuffer.length <= 12 * 1024 * 1024) {
        promptParts.push({
          inlineData: { mimeType: 'application/pdf', data: cleanB64 },
        });
      }
    }

    const instruction = [
      `Ekstrak seluruh KUNCI JAWABAN resmi dari dokumen/foto guru berikut untuk mata pelajaran "${subject}".`,
      examTitleHint ? `Konteks judul ulangan: "${examTitleHint}".` : '',
      'Aturan ekstraksi super teliti:',
      '1. Baca semua nomor soal secara berurutan (1, 2, 3, dst.), termasuk jika disajikan dalam beberapa kolom atau tabel.',
      '2. Jika soal berbentuk Pilihan Ganda (PG), tulis huruf pilihan yang benar dengan rapi (mis. "A", "B", "C", "D", atau "E"). Jika kunci juga mencantumkan teks pilihan, utamakan huruf kapital opsi yang benar pada field answer jika jelas berupa PG, atau tulis jawaban singkat/poin inti untuk isian/uraian.',
      '3. Tentukan questionType persis salah satu dari: "pg", "isian", atau "uraian".',
      '4. Isi detectedTitle dengan judul ulangan/dokumen jika tampak pada header, atau kosongkan "" jika tidak ada.',
      '5. Jangan melewatkan nomor apa pun yang terlihat pada kunci jawaban.',
      officeOrTextContent ? `\nTEKS DOKUMEN KUNCI JAWABAN:\n${officeOrTextContent.slice(0, 45000)}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    promptParts.push({ text: instruction });

    if (
      promptParts.length === 1 &&
      !officeOrTextContent &&
      detected.kind !== 'image' &&
      detected.kind !== 'pdf'
    ) {
      res.status(400).json({
        error: 'Format file kunci jawaban tidak terbaca. Gunakan foto (JPG/PNG/HEIC/WEBP/TIFF), PDF, Word (.docx), Excel (.xlsx), atau teks.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: promptParts,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedTitle: { type: Type.STRING },
              totalQuestions: { type: Type.INTEGER },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    number: { type: Type.INTEGER },
                    answer: { type: Type.STRING },
                    questionType: {
                      type: Type.STRING,
                      enum: ['pg', 'isian', 'uraian'],
                    },
                  },
                  required: ['number', 'answer', 'questionType'],
                },
              },
            },
            required: ['detectedTitle', 'totalQuestions', 'items'],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}') as {
        detectedTitle?: unknown;
        totalQuestions?: unknown;
        items?: unknown;
      };

      const rawItems = Array.isArray(parsed.items) ? parsed.items.slice(0, 200) : [];
      const itemMap = new Map<number, ServerAnswerKeyItem>();

      rawItems.forEach((raw, idx) => {
        const obj = (raw || {}) as Record<string, unknown>;
        const num = Number(obj.number);
        const qNum = Number.isFinite(num) && num >= 1 && num <= 200 ? Math.round(num) : idx + 1;
        const rawAns = typeof obj.answer === 'string' ? obj.answer.trim().slice(0, 160) : '';
        const qType =
          obj.questionType === 'isian' || obj.questionType === 'uraian' ? obj.questionType : 'pg';
        const letter = qType === 'pg' ? extractMcqLetter(rawAns) : null;
        const cleanAnswer = letter || rawAns || '-';
        itemMap.set(qNum, {
          number: qNum,
          answer: cleanAnswer,
          questionType: qType,
        });
      });

      const items = Array.from(itemMap.values()).sort((a, b) => a.number - b.number);
      if (items.length === 0) {
        res.status(422).json({
          error: 'Kunci jawaban tidak terbaca dari file. Pastikan nomor soal dan jawabannya terlihat jelas.',
        });
        return;
      }

      const formattedKeyText = items
        .map((it) => `${it.number}. ${it.answer}`)
        .join('\n')
        .slice(0, 4000);

      res.json({
        result: {
          detectedTitle:
            typeof parsed.detectedTitle === 'string' ? parsed.detectedTitle.trim().slice(0, 140) : '',
          totalQuestions: Math.max(
            items.length,
            Math.min(200, Math.round(Number(parsed.totalQuestions) || items.length))
          ),
          items,
          formattedKeyText,
        },
      });
    } catch (err) {
      const mapped = mapPdfErrorToHttp(
        err,
        'Gagal membaca file kunci jawaban. Pastikan foto/dokumen jelas dan tidak terproteksi kata sandi.'
      );
      res.status(mapped.status).json({ error: mapped.error });
    }
  });

  app.post('/api/exam-grader/scan', async (req: Request, res: Response) => {
    const uid = await verifyBearerUid(req, res);
    if (!uid) return;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({ error: 'Layanan pemeriksa ulangan AI belum dikonfigurasi pada server.' });
      return;
    }

    const body = req.body as {
      imageBase64?: unknown;
      dataBase64?: unknown;
      fileName?: unknown;
      mimeType?: unknown;
      extractedTextFallback?: unknown;
      extractedPageImages?: unknown;
      examTitle?: unknown;
      subject?: unknown;
      scoringMode?: unknown;
      pointsPerCorrect?: unknown;
      questionCountHint?: unknown;
      answerKey?: unknown;
      answerKeyItems?: unknown;
      kkm?: unknown;
    };

    const fileName = typeof body.fileName === 'string' ? body.fileName.trim().slice(0, 180) : '';
    const rawMime = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
    const rawB64 =
      typeof body.dataBase64 === 'string' && body.dataBase64.trim()
        ? body.dataBase64.trim()
        : typeof body.imageBase64 === 'string'
          ? body.imageBase64.trim()
          : '';
    const cleanB64 = rawB64.replace(/^data:[^;]+;base64,/, '');
    const extractedTextFallback =
      typeof body.extractedTextFallback === 'string'
        ? body.extractedTextFallback.trim().slice(0, MAX_TEXT_CHARS)
        : '';
    const extractedPageImages = Array.isArray(body.extractedPageImages)
      ? body.extractedPageImages
          .filter(
            (img): img is { pageNum?: number; base64Jpeg: string } =>
              Boolean(
                img &&
                  typeof img === 'object' &&
                  typeof (img as { base64Jpeg?: unknown }).base64Jpeg === 'string' &&
                  (img as { base64Jpeg: string }).base64Jpeg.length > 0
              )
          )
          .slice(0, 8)
      : [];

    if (!cleanB64 && !extractedTextFallback && extractedPageImages.length === 0) {
      res.status(400).json({ error: 'File atau foto lembar ulangan belum dipilih.' });
      return;
    }

    const fileBuffer = cleanB64 ? Buffer.from(cleanB64, 'base64') : Buffer.alloc(0);
    if (fileBuffer.length > 15 * 1024 * 1024 && !extractedTextFallback && extractedPageImages.length === 0) {
      res.status(400).json({
        error: 'Ukuran file lembar ulangan maksimal 15 MB.',
      });
      return;
    }

    const detected = detectDocumentFormat(fileName || 'lembar_ulangan.jpg', rawMime, fileBuffer);
    let officeOrTextContent = extractedTextFallback;

    if (
      !officeOrTextContent &&
      fileBuffer.length > 0 &&
      (detected.kind === 'docx' ||
        detected.kind === 'xlsx' ||
        detected.kind === 'pptx' ||
        detected.kind === 'text')
    ) {
      try {
        officeOrTextContent = await extractReadableTextByKind(fileBuffer, detected.kind, detected.ext);
      } catch {
        officeOrTextContent = '';
      }
    }

    const examTitle =
      typeof body.examTitle === 'string' && body.examTitle.trim()
        ? body.examTitle.trim().slice(0, 140)
        : 'Ulangan Harian';
    const subject =
      typeof body.subject === 'string' && body.subject.trim()
        ? body.subject.trim().slice(0, 100)
        : "Pendidikan Al-Qur'an dan Budi Pekerti";
    const scoringMode = body.scoringMode === 'auto_100' ? 'auto_100' : 'per_question';
    const rawPts = Number(body.pointsPerCorrect);
    const pointsPerCorrect =
      Number.isFinite(rawPts) && rawPts > 0 ? Math.min(100, Math.max(0.1, rawPts)) : 10;
    const rawHint = Number(body.questionCountHint);
    const questionCountHint =
      Number.isFinite(rawHint) && rawHint > 0 ? Math.min(200, Math.round(rawHint)) : 0;
    const answerKey = typeof body.answerKey === 'string' ? body.answerKey.trim().slice(0, 4000) : '';
    const rawKkm = Number(body.kkm);
    const kkm = Number.isFinite(rawKkm) ? Math.min(100, Math.max(0, rawKkm)) : 75;

    // Susun Master Key terstruktur dari payload atau parsing teks kunci
    const structuredKeyItems: ServerAnswerKeyItem[] = [];
    if (Array.isArray(body.answerKeyItems) && body.answerKeyItems.length > 0) {
      const seenNums = new Set<number>();
      body.answerKeyItems.slice(0, 200).forEach((rawIt, idx) => {
        const obj = (rawIt || {}) as Record<string, unknown>;
        const num = Number(obj.number);
        const qNum = Number.isFinite(num) && num >= 1 && num <= 200 ? Math.round(num) : idx + 1;
        const ans = typeof obj.answer === 'string' ? obj.answer.trim().slice(0, 160) : '';
        if (ans && !seenNums.has(qNum)) {
          seenNums.add(qNum);
          const qType =
            obj.questionType === 'isian' || obj.questionType === 'uraian'
              ? obj.questionType
              : extractMcqLetter(ans)
                ? 'pg'
                : 'isian';
          structuredKeyItems.push({ number: qNum, answer: ans, questionType: qType });
        }
      });
      structuredKeyItems.sort((a, b) => a.number - b.number);
    } else if (answerKey) {
      structuredKeyItems.push(...parseAnswerKeyItemsFromText(answerKey));
    }

    const effectiveCountHint = Math.max(
      questionCountHint,
      structuredKeyItems.length > 0 ? structuredKeyItems[structuredKeyItems.length - 1].number : 0
    );

    const formattedMasterKeyPrompt =
      structuredKeyItems.length > 0
        ? structuredKeyItems.map((k) => `${k.number}. ${k.answer}`).join('\n')
        : answerKey;

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const promptText = [
      `Anda adalah sistem koreksi lembar jawaban ulangan siswa SMP berpresisi tinggi untuk mata pelajaran "${subject}" (Judul Ulangan: "${examTitle}").`,
      'Periksa lembar jawaban siswa pada foto/dokumen berikut dengan kecermatan maksimal dan keluarkan JSON sesuai skema.',
      'Instruksi ketelitian tinggi:',
      '1. Baca nama siswa (studentNameDetected) dan nama kelas (classDetected) pada bagian atas lembar jawaban. Kosongkan "" jika tidak terlihat.',
      effectiveCountHint > 0
        ? `2. Pastikan SEMUA nomor soal dari 1 sampai ${effectiveCountHint} diperiksa berurutan tanpa melompati satu nomor pun (periksa kolom kiri, kolom kanan, atau kotak LJK secara sistematis).`
        : '2. Identifikasi semua nomor soal yang tampak pada lembar jawaban secara berurutan (termasuk tata letak multi-kolom).',
      formattedMasterKeyPrompt
        ? [
            '3. KUNCI JAWABAN MASTER RESMI DARI GURU TELAH TERINTEGRASI:',
            formattedMasterKeyPrompt,
            'TUGAS UTAMA ANDA:',
            '- Untuk setiap nomor soal, baca jawaban yang benar-benar dipilih/ditulis siswa (lingkaran, silang X, centang, garis bawah, atau tulisan tangan/ketikan).',
            '- Jika siswa mencoret satu pilihan lalu memilih/melingkari pilihan lain, ambil pilihan akhir siswa dan beri catatan singkat "Koreksi coretan" di field note.',
            '- Jika siswa tidak menjawab nomor tertentu, isi studentAnswer dengan "" dan status "kosong".',
            '- Untuk soal Pilihan Ganda, tulis huruf opsi jawaban siswa dengan jelas di studentAnswer (mis. "A", "B", "C", "D", atau "E").',
            '- Bandingkan tepat terhadap Kunci Jawaban Master di atas; tulis kunci resmi ke correctAnswer.',
          ].join('\n')
        : '3. Tidak ada kunci jawaban tertulis dari guru. Jika lembar sudah memiliki tanda koreksi guru (centang/silang/skor) ikuti tanda tersebut secara presisi; jika belum ada, evaluasi setiap jawaban siswa secara objektif. Jika gambar buram/ragu, beri status "perlu_cek".',
      '4. Gunakan status persis salah satu dari: "benar", "salah", "kosong", atau "perlu_cek".',
      '5. Tulis ringkasan singkat (summaryNote, 1-2 kalimat bahasa Indonesia) mengenai capaian siswa dan nomor yang perlu diperhatikan.',
      officeOrTextContent ? `\nTEKS LEMBAR JAWABAN SISWA:\n${officeOrTextContent.slice(0, 45000)}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const scanParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

    if (detected.kind === 'pdf') {
      if (extractedPageImages.length > 0) {
        extractedPageImages.forEach((img) => {
          scanParts.push({
            inlineData: { mimeType: 'image/jpeg', data: img.base64Jpeg },
          });
        });
      } else if (cleanB64 && fileBuffer.length <= 12 * 1024 * 1024) {
        scanParts.push({
          inlineData: { mimeType: 'application/pdf', data: cleanB64 },
        });
      }
    } else if (detected.kind === 'image' && cleanB64) {
      const normalizedImg = await normalizeExamImageForGemini(fileBuffer, detected.normalizedMime, cleanB64);
      scanParts.push({
        inlineData: {
          mimeType: normalizedImg.mimeType,
          data: normalizedImg.data,
        },
      });
    } else if (extractedPageImages.length > 0) {
      extractedPageImages.forEach((img) => {
        scanParts.push({
          inlineData: { mimeType: 'image/jpeg', data: img.base64Jpeg },
        });
      });
    }

    if (scanParts.length === 0 && !officeOrTextContent) {
      res.status(400).json({
        error:
          'Format file belum dapat dibaca langsung. Gunakan foto (JPG/PNG/HEIC/WEBP/TIFF/BMP), PDF, Word (.docx), Excel (.xlsx), atau file teks.',
      });
      return;
    }

    scanParts.push({ text: promptText });

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: scanParts,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              studentNameDetected: { type: Type.STRING },
              classDetected: { type: Type.STRING },
              detectedQuestionCount: { type: Type.INTEGER },
              summaryNote: { type: Type.STRING },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    number: { type: Type.INTEGER },
                    studentAnswer: { type: Type.STRING },
                    correctAnswer: { type: Type.STRING },
                    status: {
                      type: Type.STRING,
                      enum: ['benar', 'salah', 'kosong', 'perlu_cek'],
                    },
                    note: { type: Type.STRING },
                  },
                  required: ['number', 'studentAnswer', 'correctAnswer', 'status'],
                },
              },
            },
            required: ['studentNameDetected', 'detectedQuestionCount', 'summaryNote', 'questions'],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}') as {
        studentNameDetected?: unknown;
        classDetected?: unknown;
        detectedQuestionCount?: unknown;
        summaryNote?: unknown;
        questions?: unknown;
      };

      const rawQuestions = Array.isArray(parsed.questions) ? parsed.questions.slice(0, 200) : [];
      const validStatuses = new Set(['benar', 'salah', 'kosong', 'perlu_cek']);
      const questionMap = new Map<
        number,
        {
          number: number;
          studentAnswer: string;
          correctAnswer: string;
          status: 'benar' | 'salah' | 'kosong' | 'perlu_cek';
          note: string;
        }
      >();

      rawQuestions.forEach((item, idx) => {
        const q = (item || {}) as Record<string, unknown>;
        const qNumRaw = Number(q.number);
        const qNum = Number.isFinite(qNumRaw) && qNumRaw > 0 ? Math.round(qNumRaw) : idx + 1;
        const statusStr =
          typeof q.status === 'string' && validStatuses.has(q.status) ? q.status : 'perlu_cek';
        questionMap.set(qNum, {
          number: qNum,
          studentAnswer:
            typeof q.studentAnswer === 'string' && q.studentAnswer.trim()
              ? q.studentAnswer.trim().slice(0, 120)
              : '-',
          correctAnswer:
            typeof q.correctAnswer === 'string' && q.correctAnswer.trim()
              ? q.correctAnswer.trim().slice(0, 120)
              : '-',
          status: statusStr as 'benar' | 'salah' | 'kosong' | 'perlu_cek',
          note: typeof q.note === 'string' ? q.note.trim().slice(0, 160) : '',
        });
      });

      // Verifikasi deterministik 100% terhadap Kunci Jawaban Master (khusus PG & kelengkapan nomor)
      if (structuredKeyItems.length > 0) {
        const blankTokens = new Set(['-', 'kosong', 'tidak dijawab', 'tidak ada', 'blank', '']);
        for (const keyItem of structuredKeyItems) {
          const existingQ = questionMap.get(keyItem.number) || {
            number: keyItem.number,
            studentAnswer: '-',
            correctAnswer: keyItem.answer,
            status: 'kosong' as const,
            note: 'Nomor tidak terbaca / kosong pada lembar',
          };

          // Kunci jawaban selalu disinkronkan langsung dari Master Key
          existingQ.correctAnswer = keyItem.answer.slice(0, 120);

          const stuClean = existingQ.studentAnswer.trim();
          const stuLower = stuClean.toLowerCase();
          if (blankTokens.has(stuLower)) {
            existingQ.studentAnswer = '-';
            existingQ.status = 'kosong';
          } else {
            const keyLetter = extractMcqLetter(keyItem.answer);
            if (keyLetter) {
              const stuLetter = extractMcqLetter(stuClean);
              if (stuLetter) {
                existingQ.studentAnswer = stuLetter;
                existingQ.status = stuLetter === keyLetter ? 'benar' : 'salah';
              }
            }
          }

          questionMap.set(keyItem.number, existingQ);
        }
      }

      const questions = Array.from(questionMap.values()).sort((a, b) => a.number - b.number);

      const detectedCountRaw = Number(parsed.detectedQuestionCount);
      const totalQuestions = Math.max(
        1,
        Math.min(
          200,
          effectiveCountHint > 0
            ? Math.max(effectiveCountHint, questions.length)
            : questions.length > 0
              ? questions.length
              : Number.isFinite(detectedCountRaw) && detectedCountRaw > 0
                ? Math.round(detectedCountRaw)
                : 1
        )
      );

      const correctCount = questions.filter((q) => q.status === 'benar').length;
      const blankCount = questions.filter((q) => q.status === 'kosong').length;
      const wrongCount = Math.max(0, totalQuestions - correctCount - blankCount);

      const score =
        scoringMode === 'per_question'
          ? Math.min(100, Math.round(correctCount * pointsPerCorrect * 10) / 10)
          : Math.min(100, Math.round((correctCount / totalQuestions) * 1000) / 10);

      res.json({
        result: {
          studentNameDetected:
            typeof parsed.studentNameDetected === 'string'
              ? parsed.studentNameDetected.trim().slice(0, 80)
              : '',
          classDetected:
            typeof parsed.classDetected === 'string'
              ? parsed.classDetected.trim().slice(0, 40)
              : '',
          totalQuestions,
          correctCount,
          wrongCount,
          blankCount,
          score,
          passedKkm: score >= kkm,
          summaryNote:
            typeof parsed.summaryNote === 'string'
              ? parsed.summaryNote.trim().slice(0, 600)
              : '',
          questions,
        },
      });
    } catch (err) {
      const mapped = mapPdfErrorToHttp(
        err,
        'Gagal membaca foto lembar ulangan. Pastikan foto terang dan tulisan terbaca jelas.'
      );
      res.status(mapped.status).json({ error: mapped.error });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const typedErr = err as { status?: number; type?: string; message?: string };
    const status = typedErr?.type === 'entity.too.large' ? 413 : typedErr?.status || 500;
    const message =
      status === 413
        ? 'Ukuran payload melebihi batas pengiriman server. Silakan gunakan unggah bertahap atau perkecil ukuran file.'
        : err instanceof Error
          ? err.message
          : 'Kesalahan server internal.';
    if (!res.headersSent) {
      res.status(status).json({ error: message });
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server berjalan pada port ${PORT}`);
  });
}

void startServer();
