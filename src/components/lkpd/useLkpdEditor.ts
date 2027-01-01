import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { saveLkpd } from '../../lib/firestoreService';
import type { LkpdFeedback } from './useLkpdLibrary';
import { subjectUsesPaiElements, type CurriculumItem, type TeacherProfile } from '../../types/pai';



interface UseLkpdEditorParams {
  curriculumItems: CurriculumItem[];
  filterGrade: 'all' | '7' | '8' | '9';
  filterSemester: 'all' | 'Ganjil' | 'Genap';
  filterSubject: string;
  onRefreshAll: () => Promise<void>;
  profile: TeacherProfile | null;
  setFeedback: Dispatch<SetStateAction<LkpdFeedback>>;
  setSelectedId: Dispatch<SetStateAction<string>>;
  subjects: string[];
  uid: string;
}

import { useLkpdGeneration } from './useLkpdGeneration';

import { useLkpdFormState } from './useLkpdFormState';
import { useLkpdOpeners } from './useLkpdOpeners';

export function useLkpdEditor({
  curriculumItems,
  filterGrade,
  filterSemester,
  filterSubject,
  onRefreshAll,
  profile,
  setFeedback,
  setSelectedId,
  subjects,
  uid,
}: UseLkpdEditorParams) {

const form = useLkpdFormState({ subjects });
const { openEditModal, openManualCreate } = useLkpdOpeners({
  form, subjects, profile, filterSubject, filterGrade, filterSemester,
});
const {
  setShowEditor,
  editingLkpd,
  formSubject,
  formGrade,
  formSemester,
  formElement,
  formKdCode,
  formTopicTitle,
  formLkpdTitle,
  formCompetencyBasic,
  formIndicators,
  formObjectives,
  formTools,
  formSteps,
  formActivities,
  formRubric,
  formMinutes,
  formBookId,
  formCurriculumId,
  formPageRange,
  setShowPickerModal,
  pickerSearch,
  generatingForId,
  setGeneratingForId,
  setSaving,
  regenerating,
  setRegenerating,
} = form;



const handleSaveEditor = async (e: FormEvent) => {
  e.preventDefault();
  if (!formTopicTitle.trim() || !formLkpdTitle.trim() || !formActivities.trim()) return;
  const usesElements = subjectUsesPaiElements(formSubject);
  setSaving(true);
  setFeedback(null);
  try {
    const savedId = await saveLkpd(
      uid,
      {
        subject: formSubject || subjects[0],
        gradeLevel: formGrade,
        semester: formSemester,
        elementPai: usesElements
          ? formElement === 'Umum'
            ? "Al-Qur'an dan Hadis"
            : formElement
          : 'Umum',
        kdCode: formKdCode.trim(),
        topicTitle: formTopicTitle.trim(),
        lkpdTitle: formLkpdTitle.trim(),
        competencyBasic:
          formCompetencyBasic.trim() || `Memahami dan menerapkan materi ${formTopicTitle.trim()}.`,
        indicators:
          formIndicators.trim() || `1. Memahami pokok bahasan ${formTopicTitle.trim()}.`,
        learningObjectives:
          formObjectives.trim() ||
          `Peserta didik mampu memahami dan mempraktikkan materi ${formTopicTitle.trim()}.`,
        toolsAndMaterials: formTools.trim(),
        workSteps: formSteps.trim(),
        activitiesAndQuestions: formActivities.trim(),
        assessmentRubric: formRubric.trim(),
        estimatedMinutes: Math.max(10, Math.min(240, Number(formMinutes) || 60)),
        bookId: formBookId,
        curriculumItemId: formCurriculumId,
        pageRange: formPageRange,
      },
      editingLkpd?.id
    );
    await onRefreshAll();
    setSelectedId(savedId);
    setShowEditor(false);
    setFeedback({
      type: 'success',
      message: editingLkpd
        ? 'Perubahan LKPD berhasil disimpan.'
        : 'LKPD baru berhasil dibuat dan siap dicetak.',
    });
  } catch (err) {
    setFeedback({
      type: 'error',
      message: err instanceof Error ? err.message : 'Gagal menyimpan LKPD.',
    });
  } finally {
    setSaving(false);
  }
};

const generation = useLkpdGeneration({
  uid, curriculumItems, pickerSearch, onRefreshAll,
  setFeedback, setSelectedId, setShowPickerModal, setGeneratingForId, setRegenerating,
  generatingForId, regenerating,
});

return {
    ...generation,
    ...form,
    handleSaveEditor,
    openEditModal,
    openManualCreate,
  };
}
