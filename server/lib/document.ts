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

import { MAX_TEXTBOOK_BYTES, MAX_TEXT_CHARS, MAX_UNCOMPRESSED_ZIP_ENTRY_BYTES } from '../config.ts';

export function decodeXmlEntities(input: string): string {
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
export function extractZipEntries(buffer: Buffer): Map<string, Buffer> {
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

export function extractTextFromXlsx(buffer: Buffer): string {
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

export function extractTextFromPptx(buffer: Buffer): string {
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

