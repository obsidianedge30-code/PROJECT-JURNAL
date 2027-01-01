import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { auth } from '../../lib/firebase';
import { saveModulAjar, saveModulAjarsBulk } from '../../lib/firestoreService';
import type { CurriculumItem, ModulAjar, Textbook } from '../../types/pai';

export type ModulFeedback = { type: 'success' | 'error'; message: string } | null;


interface GeneratedModulDraft {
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

interface UseModulGenerationParams {
  uid: string;
  curriculumItems: CurriculumItem[];
  textbookById: Map<string, Textbook>;
  activeModul: ModulAjar | null;
  setFeedback: Dispatch<SetStateAction<ModulFeedback>>;
  setSelectedId: Dispatch<SetStateAction<string>>;
  setFilterBookId: Dispatch<SetStateAction<string>>;
  setShowPickerModal: Dispatch<SetStateAction<boolean>>;
  onRefreshAll: () => Promise<void>;
}

export function useModulGeneration({
  uid,
  curriculumItems,
  textbookById,
  activeModul,
  setFeedback,
  setSelectedId,
  setFilterBookId,
  setShowPickerModal,
  onRefreshAll,
}: UseModulGenerationParams) {

const [generatingForId, setGeneratingForId] = useState<string | null>(null);
const [generatingBookId, setGeneratingBookId] = useState<string | null>(null);

const [regenerating, setRegenerating] = useState(false);

const handleGenerateAllForBook = async (
  book: Textbook,
  chaptersToBuild: CurriculumItem[]
) => {
  if (chaptersToBuild.length === 0 || generatingBookId) return;
  setGeneratingBookId(book.id);
  setFeedback(null);
  try {
    const token = await auth.currentUser?.getIdToken();
    if (!token) throw new Error('Sesi masuk tidak ditemukan. Silakan masuk ulang.');

    const res = await fetch('/api/modul-ajar/generate', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        bookId: book.id,
        bookTitle: book.title,
        subject: book.subject,
        gradeLevel: book.gradeLevel,
        chapters: chaptersToBuild.map((c) => ({
          kdCode: c.kdCode || '',
          topicTitle: c.topicTitle,
          semester: c.semester,
          elementPai: c.elementPai,
          competencyBasic: c.competencyBasic,
          indicators: c.indicators,
          subMaterials: c.subMaterials || '',
          allocationJp: c.allocationJp,
          pageRange: c.pageRange || '',
        })),
      }),
    });
    const data = (await res.json()) as {
      modulAjars?: GeneratedModulDraft[];
      error?: string;
    };
    if (!res.ok || !Array.isArray(data.modulAjars)) {
      throw new Error(data.error || 'Gagal menyusun Modul Ajar otomatis dari buku ajar.');
    }

    const payloads: Omit<ModulAjar, 'id' | 'ownerId'>[] = chaptersToBuild.map((ch, idx) => {
      const draft = data.modulAjars?.[idx];
      const gradeRoman = ch.gradeLevel === '7' ? 'VII' : ch.gradeLevel === '8' ? 'VIII' : 'IX';
      return {
        subject: ch.subject,
        gradeLevel: ch.gradeLevel,
        semester: ch.semester,
        elementPai: ch.elementPai,
        kdCode: ch.kdCode || '',
        topicTitle: ch.topicTitle,
        moduleTitle: draft?.moduleTitle || `Modul Ajar ${ch.kdCode ? `${ch.kdCode}: ` : ''}${ch.topicTitle}`,
        phase: draft?.phase || `Fase D (Kelas ${gradeRoman})`,
        allocationJp: ch.allocationJp || 6,
        meetingCount: draft?.meetingCount || Math.max(1, Math.round((ch.allocationJp || 4) / 2)),
        kompetensiAwal: draft?.kompetensiAwal || `Pengetahuan awal terkait ${ch.topicTitle}.`,
        profilPelajar:
          draft?.profilPelajar ||
          'Beriman, bertakwa kepada Tuhan YME dan berakhlak mulia; Bernalar kritis; Gotong royong.',
        saranaPrasarana:
          draft?.saranaPrasarana || `Buku "${book.title}"${ch.pageRange ? ` (${ch.pageRange})` : ''}, Mushaf, LKPD.`,
        targetPesertaDidik: draft?.targetPesertaDidik || `Peserta didik reguler Kelas ${gradeRoman} SMP.`,
        modelPembelajaran: draft?.modelPembelajaran || 'Discovery Learning (Tatap Muka)',
        capaianPembelajaran: draft?.capaianPembelajaran || ch.competencyBasic,
        tujuanPembelajaran: draft?.tujuanPembelajaran || ch.indicators,
        pemahamanBermakna: draft?.pemahamanBermakna || `Memahami ${ch.topicTitle} dalam kehidupan.`,
        pertanyaanPemantik: draft?.pertanyaanPemantik || `Mengapa penting mempelajari ${ch.topicTitle}?`,
        kegiatanPembelajaran: draft?.kegiatanPembelajaran || `Pendahuluan, Inti, dan Penutup untuk ${ch.topicTitle}.`,
        asesmen: draft?.asesmen || 'Asesmen Diagnostik, Formatif, dan Sumatif.',
        pengayaanRemedial: draft?.pengayaanRemedial || 'Pengayaan & Remedial sesuai ketuntasan.',
        refleksi: draft?.refleksi || 'Refleksi Guru dan Peserta Didik.',
        bahanBacaan: draft?.bahanBacaan || `Buku "${book.title}"${ch.pageRange ? ` (${ch.pageRange})` : ''}.`,
        glosarium: draft?.glosarium || `${ch.topicTitle}: Tema pembelajaran utama.`,
        daftarPustaka: draft?.daftarPustaka || `${book.title}. Kemendikbudristek RI.`,
        bookId: book.id,
        curriculumItemId: ch.id,
        pageRange: ch.pageRange || '',
      };
    });

    const createdIds = await saveModulAjarsBulk(uid, payloads);
    await onRefreshAll();
    setFilterBookId(book.id);
    if (createdIds[0]) setSelectedId(createdIds[0]);
    setFeedback({
      type: 'success',
      message: `${payloads.length} Modul Ajar lengkap untuk buku "${book.title}" berhasil dibuat otomatis dan siap diunduh.`,
    });
  } catch (err) {
    setFeedback({
      type: 'error',
      message: err instanceof Error ? err.message : 'Gagal menyusun Modul Ajar dari buku.',
    });
  } finally {
    setGeneratingBookId(null);
  }
};

const handleGenerateFromCurriculum = async (item: CurriculumItem) => {
  setGeneratingForId(item.id);
  setFeedback(null);
  try {
    const token = await auth.currentUser?.getIdToken();
    if (!token) throw new Error('Sesi masuk tidak ditemukan. Silakan masuk ulang.');

    const book = item.bookId ? textbookById.get(item.bookId) : undefined;
    const res = await fetch('/api/modul-ajar/generate', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        subject: item.subject,
        gradeLevel: item.gradeLevel,
        semester: item.semester,
        elementPai: item.elementPai,
        kdCode: item.kdCode || '',
        topicTitle: item.topicTitle,
        competencyBasic: item.competencyBasic,
        indicators: item.indicators,
        subMaterials: item.subMaterials || '',
        allocationJp: item.allocationJp,
        pageRange: item.pageRange || '',
        bookId: item.bookId || '',
        bookTitle: book?.title || '',
      }),
    });
    const data = (await res.json()) as { modulAjar?: GeneratedModulDraft; error?: string };
    if (!res.ok || !data.modulAjar) {
      throw new Error(data.error || 'Gagal menyusun Modul Ajar dari materi terpilih.');
    }

    const draft = data.modulAjar;
    const newId = await saveModulAjar(uid, {
      subject: item.subject,
      gradeLevel: item.gradeLevel,
      semester: item.semester,
      elementPai: item.elementPai,
      kdCode: item.kdCode || '',
      topicTitle: item.topicTitle,
      moduleTitle: draft.moduleTitle,
      phase: draft.phase,
      allocationJp: item.allocationJp,
      meetingCount: draft.meetingCount,
      kompetensiAwal: draft.kompetensiAwal,
      profilPelajar: draft.profilPelajar,
      saranaPrasarana: draft.saranaPrasarana,
      targetPesertaDidik: draft.targetPesertaDidik,
      modelPembelajaran: draft.modelPembelajaran,
      capaianPembelajaran: draft.capaianPembelajaran,
      tujuanPembelajaran: draft.tujuanPembelajaran,
      pemahamanBermakna: draft.pemahamanBermakna,
      pertanyaanPemantik: draft.pertanyaanPemantik,
      kegiatanPembelajaran: draft.kegiatanPembelajaran,
      asesmen: draft.asesmen,
      pengayaanRemedial: draft.pengayaanRemedial,
      refleksi: draft.refleksi,
      bahanBacaan: draft.bahanBacaan,
      glosarium: draft.glosarium,
      daftarPustaka: draft.daftarPustaka,
      bookId: item.bookId || '',
      curriculumItemId: item.id,
      pageRange: item.pageRange || '',
    });

    await onRefreshAll();
    setSelectedId(newId);
    setShowPickerModal(false);
    setFeedback({
      type: 'success',
      message: `Modul Ajar "${draft.moduleTitle}" berhasil disusun otomatis dan siap diunduh.`,
    });
  } catch (err) {
    setFeedback({
      type: 'error',
      message: err instanceof Error ? err.message : 'Gagal menyusun Modul Ajar.',
    });
  } finally {
    setGeneratingForId(null);
  }
};

const handleRegenerateActive = async () => {
  if (!activeModul || regenerating) return;
  setRegenerating(true);
  setFeedback(null);
  try {
    const token = await auth.currentUser?.getIdToken();
    if (!token) throw new Error('Sesi masuk tidak ditemukan.');

    const linkedKur = curriculumItems.find((c) => c.id === activeModul.curriculumItemId);
    const linkedBook = activeModul.bookId ? textbookById.get(activeModul.bookId) : undefined;
    const res = await fetch('/api/modul-ajar/generate', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        subject: activeModul.subject,
        gradeLevel: activeModul.gradeLevel,
        semester: activeModul.semester,
        elementPai: activeModul.elementPai,
        kdCode: activeModul.kdCode || '',
        topicTitle: activeModul.topicTitle,
        competencyBasic: linkedKur?.competencyBasic || activeModul.capaianPembelajaran,
        indicators: linkedKur?.indicators || activeModul.tujuanPembelajaran,
        subMaterials: linkedKur?.subMaterials || '',
        allocationJp: activeModul.allocationJp,
        pageRange: activeModul.pageRange || '',
        bookId: activeModul.bookId || '',
        bookTitle: linkedBook?.title || '',
      }),
    });
    const data = (await res.json()) as { modulAjar?: GeneratedModulDraft; error?: string };
    if (!res.ok || !data.modulAjar) {
      throw new Error(data.error || 'Gagal menyusun ulang Modul Ajar.');
    }

    const d = data.modulAjar;
    await saveModulAjar(
      uid,
      {
        ...activeModul,
        moduleTitle: d.moduleTitle,
        phase: d.phase,
        meetingCount: d.meetingCount,
        kompetensiAwal: d.kompetensiAwal,
        profilPelajar: d.profilPelajar,
        saranaPrasarana: d.saranaPrasarana,
        targetPesertaDidik: d.targetPesertaDidik,
        modelPembelajaran: d.modelPembelajaran,
        capaianPembelajaran: d.capaianPembelajaran,
        tujuanPembelajaran: d.tujuanPembelajaran,
        pemahamanBermakna: d.pemahamanBermakna,
        pertanyaanPemantik: d.pertanyaanPemantik,
        kegiatanPembelajaran: d.kegiatanPembelajaran,
        asesmen: d.asesmen,
        pengayaanRemedial: d.pengayaanRemedial,
        refleksi: d.refleksi,
        bahanBacaan: d.bahanBacaan,
        glosarium: d.glosarium,
        daftarPustaka: d.daftarPustaka,
      },
      activeModul.id
    );

    await onRefreshAll();
    setFeedback({
      type: 'success',
      message: 'Modul Ajar berhasil diperbarui dengan rumusan kegiatan dan asesmen terbaru.',
    });
  } catch (err) {
    setFeedback({
      type: 'error',
      message: err instanceof Error ? err.message : 'Gagal menyusun ulang Modul Ajar.',
    });
  } finally {
    setRegenerating(false);
  }
};

return {
  generatingForId,
  generatingBookId,
  regenerating,
  handleGenerateAllForBook,
  handleGenerateFromCurriculum,
  handleRegenerateActive,
};
}
