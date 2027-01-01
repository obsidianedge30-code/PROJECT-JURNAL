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

import { parseJsonFromModel } from './parsing.ts';
import { ALLOWED_PAI_ELEMENTS } from './contentCore.ts';

export interface LkpdDraftOutput {
  lkpdTitle: string;
  learningObjectives: string;
  toolsAndMaterials: string;
  workSteps: string;
  activitiesAndQuestions: string;
  assessmentRubric: string;
  estimatedMinutes: number;
}

export interface ModulAjarDraftOutput {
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

export interface TextbookChapterOutput {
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

export interface AnalyzedTextbookResponse {
  bookTitle: string;
  authorOrPublisher: string;
  detectedGradeLevel: '7' | '8' | '9';
  detectedSubject: string;
  bookSummary: string;
  fileSizeBytes: number;
  chapters: TextbookChapterOutput[];
}

export const buildDeterministicLkpdFallback = (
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

export const sanitizeLkpdDraft = (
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

export async function generateLkpdsBatchWithAi(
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

