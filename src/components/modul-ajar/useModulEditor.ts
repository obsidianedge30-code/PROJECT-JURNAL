import type * as React from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { saveModulAjar } from '../../lib/firestoreService';
import { subjectUsesPaiElements } from '../../types/pai';
import type { TeacherProfile } from '../../types/pai';
import type { ModulFeedback } from './useModulGeneration';

interface UseModulEditorParams {
  uid: string;
  subjects: string[];
  profile: TeacherProfile | null;
  filterSubject: string;
  filterGrade: 'all' | '7' | '8' | '9';
  filterSemester: 'all' | 'Ganjil' | 'Genap';
  setFeedback: Dispatch<SetStateAction<ModulFeedback>>;
  setSelectedId: Dispatch<SetStateAction<string>>;
  onRefreshAll: () => Promise<void>;
}

import { useModulFormState } from './useModulFormState';

import { useModulOpeners } from './useModulOpeners';
export function useModulEditor({
  uid,
  subjects,
  profile,
  filterSubject,
  filterGrade,
  filterSemester,
  setFeedback,
  setSelectedId,
  onRefreshAll,
}: UseModulEditorParams) {

// Edit / Create Manual Modal
const form = useModulFormState(subjects);
const {
  setShowEditor,
  editingModul,
  formSubject,
  formGrade,
  formSemester,
  formElement,
  formKdCode,
  formTopicTitle,
  formModuleTitle,
  formPhase,
  formJp,
  formMeetings,
  formKompetensiAwal,
  formProfilPelajar,
  formSaranaPrasarana,
  formTarget,
  formModel,
  formCp,
  formTujuan,
  formPemahaman,
  formPemantik,
  formKegiatan,
  formAsesmen,
  formPengayaan,
  formRefleksi,
  formBahanBacaan,
  formGlosarium,
  formDaftarPustaka,
  formBookId,
  formCurriculumId,
  formPageRange,
  saving,
  setSaving,
} = form;

const { openEditModal, openManualCreate } = useModulOpeners({
  form, subjects, profile, filterSubject, filterGrade, filterSemester,
});

const handleSaveEditor = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!formTopicTitle.trim() || saving) return;
  setSaving(true);
  setFeedback(null);
  try {
    const savedId = await saveModulAjar(
      uid,
      {
        subject: formSubject,
        gradeLevel: formGrade,
        semester: formSemester,
        elementPai: subjectUsesPaiElements(formSubject) ? formElement : 'Umum',
        kdCode: formKdCode,
        topicTitle: formTopicTitle,
        moduleTitle: formModuleTitle || `Modul Ajar: ${formTopicTitle}`,
        phase: formPhase || 'Fase D',
        allocationJp: Number(formJp) || 6,
        meetingCount: Number(formMeetings) || 2,
        kompetensiAwal: formKompetensiAwal,
        profilPelajar: formProfilPelajar,
        saranaPrasarana: formSaranaPrasarana,
        targetPesertaDidik: formTarget,
        modelPembelajaran: formModel,
        capaianPembelajaran: formCp,
        tujuanPembelajaran: formTujuan,
        pemahamanBermakna: formPemahaman,
        pertanyaanPemantik: formPemantik,
        kegiatanPembelajaran: formKegiatan,
        asesmen: formAsesmen,
        pengayaanRemedial: formPengayaan,
        refleksi: formRefleksi,
        bahanBacaan: formBahanBacaan,
        glosarium: formGlosarium,
        daftarPustaka: formDaftarPustaka,
        bookId: formBookId,
        curriculumItemId: formCurriculumId,
        pageRange: formPageRange,
      },
      editingModul?.id
    );
    await onRefreshAll();
    setSelectedId(savedId);
    setShowEditor(false);
    setFeedback({
      type: 'success',
      message: editingModul
        ? 'Perubahan Modul Ajar berhasil disimpan.'
        : 'Modul Ajar baru berhasil ditambahkan.',
    });
  } catch (err) {
    setFeedback({
      type: 'error',
      message: err instanceof Error ? err.message : 'Gagal menyimpan Modul Ajar.',
    });
  } finally {
    setSaving(false);
  }
};

return {
  ...form,
  openManualCreate,
  openEditModal,
  handleSaveEditor,
};
}
