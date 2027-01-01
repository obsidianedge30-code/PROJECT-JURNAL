import { ModulAjarDraftOutput, TextbookChapterOutput } from './lkpdEngine.ts';

export const buildDeterministicModulAjarFallback = (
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

export const sanitizeModulAjarDraft = (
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

