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

import { KALDIK_CATEGORIES, KaldikCategory, ParsedKaldikEvent, ParsedKaldikPayload } from '../config.ts';

export function isIsoDate(val: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function normalizeSemester(raw: string | undefined, startDate: string): 'Ganjil' | 'Genap' {
  if (raw === 'Ganjil' || raw === 'Genap') return raw;
  const month = Number(startDate.slice(5, 7));
  return month >= 7 ? 'Ganjil' : 'Genap';
}

export function normalizeCategory(raw: string | undefined): KaldikCategory {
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

export function sanitizeParsedResult(raw: Partial<ParsedKaldikPayload>, yearHint: string): ParsedKaldikPayload {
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

export { hasPdfSignature } from './document.ts';

export function parseJsonFromModel<T>(rawText: string): T {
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

export function salvageTruncatedBookJson(rawText: string): {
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

export async function uploadAndWaitForGeminiPdf(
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

export function mapPdfErrorToHttp(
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

