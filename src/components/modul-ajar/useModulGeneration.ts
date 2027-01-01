import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { auth } from '../../lib/firebase';
import { saveModulAjar } from '../../lib/firestoreService';
import type { CurriculumItem, ModulAjar, Textbook } from '../../types/pai';

export type ModulFeedback = { type: 'success' | 'error'; message: string } | null;


export interface GeneratedModulDraft {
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

import { useModulRegenerate } from './useModulRegenerate';

import { useModulBookGeneration } from './useModulBookGeneration';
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


const { generatingBookId, handleGenerateAllForBook } = useModulBookGeneration({
  uid,
  setFeedback,
  setFilterBookId,
  setSelectedId,
  onRefreshAll,
});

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

const regen = useModulRegenerate({ uid, curriculumItems, textbookById, activeModul, setFeedback, onRefreshAll });

return {
  ...regen,
  generatingForId,
  generatingBookId,
  handleGenerateAllForBook,
  handleGenerateFromCurriculum,
};
}
