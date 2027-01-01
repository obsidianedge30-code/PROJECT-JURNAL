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

import { DetectedFileKind, detectDocumentFormat, extractReadableTextByKind } from './document.ts';
import { parseJsonFromModel, salvageTruncatedBookJson, uploadAndWaitForGeminiPdf } from './parsing.ts';
import { ALLOWED_PAI_ELEMENTS, resolveSafeTextbookPath } from './contentCore.ts';
import { AnalyzedTextbookResponse, TextbookChapterOutput } from './lkpdEngine.ts';
import { enrichTextbookWithLkpdsAndModuls } from './enrichment.ts';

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

export async function analyzeStoredTextbookDocument(params: {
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
