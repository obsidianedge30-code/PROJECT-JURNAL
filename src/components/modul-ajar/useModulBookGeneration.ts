import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { auth } from '../../lib/firebase';
import { saveModulAjarsBulk } from '../../lib/firestoreService';
import type { CurriculumItem, ModulAjar, Textbook } from '../../types/pai';
import type { GeneratedModulDraft, ModulFeedback } from './useModulGeneration';

export interface UseModulBookGenerationParams {
  uid: string;
  setFeedback: Dispatch<SetStateAction<ModulFeedback>>;
  setFilterBookId: Dispatch<SetStateAction<string>>;
  setSelectedId: Dispatch<SetStateAction<string>>;
  onRefreshAll: () => Promise<void>;
}

export function useModulBookGeneration(params: UseModulBookGenerationParams) {
  const {
    uid,
    setFeedback,
    setFilterBookId,
    setSelectedId,
    onRefreshAll,
  } = params;

  const [generatingBookId, setGeneratingBookId] = useState<string | null>(null);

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

  return { generatingBookId, handleGenerateAllForBook };
}
