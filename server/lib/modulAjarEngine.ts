import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { parseJsonFromModel } from './parsing.ts';
import { ModulAjarDraftOutput, TextbookChapterOutput } from './lkpdEngine.ts';
import { buildDeterministicModulAjarFallback, sanitizeModulAjarDraft } from './modulAjarFallback.ts';

export { buildDeterministicModulAjarFallback, sanitizeModulAjarDraft } from './modulAjarFallback.ts';

export async function generateModulAjarsBatchWithAi(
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

