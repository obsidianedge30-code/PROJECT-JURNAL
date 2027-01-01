import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { auth } from '../../lib/firebase';
import { saveModulAjar } from '../../lib/firestoreService';
import type { GeneratedModulDraft, ModulFeedback } from './useModulGeneration';
import type { CurriculumItem, ModulAjar, Textbook } from '../../types/pai';

export interface UseModulRegenerateParams {
  uid: string;
  curriculumItems: CurriculumItem[];
  textbookById: Map<string, Textbook>;
  activeModul: ModulAjar | null;
  setFeedback: Dispatch<SetStateAction<ModulFeedback>>;
  onRefreshAll: () => Promise<void>;
}

export function useModulRegenerate(params: UseModulRegenerateParams) {
  const { uid, curriculumItems, textbookById, activeModul, setFeedback, onRefreshAll } = params;
  const [regenerating, setRegenerating] = useState(false);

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

  return { regenerating, handleRegenerateActive };
}
