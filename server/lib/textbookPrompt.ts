export interface TextbookPromptContext {
  fileName: string;
  subjectHint: string;
  gradeHint: string;
  outlineTitles: string[];
  numPages?: number;
}

export function buildTextbookPrompts(ctx: TextbookPromptContext) {
  const { fileName, subjectHint, gradeHint, outlineTitles, numPages } = ctx;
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

  return { basePromptText, conciseRescuePrompt, isAlQuranOnly };
}
