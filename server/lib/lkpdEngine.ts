







import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';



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

import { buildDeterministicLkpdFallback, sanitizeLkpdDraft } from './lkpdFallback.ts';

export { buildDeterministicLkpdFallback, sanitizeLkpdDraft } from './lkpdFallback.ts';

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

