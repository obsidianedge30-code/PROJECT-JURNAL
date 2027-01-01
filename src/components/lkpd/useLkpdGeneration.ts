import { useMemo } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { auth } from '../../lib/firebase';
import { saveLkpd } from '../../lib/firestoreService';
import type { LkpdFeedback } from './useLkpdLibrary';
import type { CurriculumItem, LkpdWorksheet } from '../../types/pai';

interface GeneratedLkpdApiResponse {
  lkpd?: {
    lkpdTitle: string;
    learningObjectives: string;
    toolsAndMaterials: string;
    workSteps: string;
    activitiesAndQuestions: string;
    assessmentRubric: string;
    estimatedMinutes: number;
  };
  error?: string;
}


export interface UseLkpdGenerationParams {
  uid: string;
  curriculumItems: CurriculumItem[];
  pickerSearch: string;
  onRefreshAll: () => Promise<void>;
  setFeedback: Dispatch<SetStateAction<LkpdFeedback>>;
  setSelectedId: Dispatch<SetStateAction<string>>;
  setShowPickerModal: Dispatch<SetStateAction<boolean>>;
  setGeneratingForId: Dispatch<SetStateAction<string | null>>;
  setRegenerating: Dispatch<SetStateAction<boolean>>;
  generatingForId: string | null;
  regenerating: boolean;
}

export function useLkpdGeneration(params: UseLkpdGenerationParams) {
  const { uid, curriculumItems, pickerSearch, onRefreshAll, setFeedback, setSelectedId, setShowPickerModal, setGeneratingForId, setRegenerating, generatingForId, regenerating } = params;
  const handleGenerateFromCurriculum = async (curr: CurriculumItem) => {
    if (generatingForId) return;
    setGeneratingForId(curr.id);
    setFeedback(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        throw new Error('Sesi masuk tidak aktif. Silakan masuk ulang.');
      }
      const res = await fetch('/api/lkpd/generate', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          subject: curr.subject,
          gradeLevel: curr.gradeLevel,
          semester: curr.semester,
          elementPai: curr.elementPai,
          kdCode: curr.kdCode,
          topicTitle: curr.topicTitle,
          competencyBasic: curr.competencyBasic,
          indicators: curr.indicators,
          subMaterials: curr.subMaterials,
          allocationJp: curr.allocationJp,
          pageRange: curr.pageRange,
          bookId: curr.bookId,
        }),
      });
      const data = (await res.json()) as GeneratedLkpdApiResponse;
      if (!res.ok || !data.lkpd) {
        throw new Error(data.error || 'Gagal menyusun LKPD otomatis.');
      }

      const newId = await saveLkpd(uid, {
        subject: curr.subject,
        gradeLevel: curr.gradeLevel,
        semester: curr.semester,
        elementPai: curr.elementPai,
        kdCode: curr.kdCode || '',
        topicTitle: curr.topicTitle,
        lkpdTitle: data.lkpd.lkpdTitle,
        competencyBasic: curr.competencyBasic,
        indicators: curr.indicators,
        learningObjectives: data.lkpd.learningObjectives,
        toolsAndMaterials: data.lkpd.toolsAndMaterials,
        workSteps: data.lkpd.workSteps,
        activitiesAndQuestions: data.lkpd.activitiesAndQuestions,
        assessmentRubric: data.lkpd.assessmentRubric,
        estimatedMinutes: data.lkpd.estimatedMinutes,
        bookId: curr.bookId || '',
        curriculumItemId: curr.id,
        pageRange: curr.pageRange || '',
      });

      await onRefreshAll();
      setSelectedId(newId);
      setShowPickerModal(false);
      setFeedback({
        type: 'success',
        message: `LKPD "${data.lkpd.lkpdTitle}" berhasil disusun otomatis dari Materi, KD & IPK.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal menyusun LKPD otomatis.',
      });
    } finally {
      setGeneratingForId(null);
    }
  };

  const handleRegenerateActive = async (item: LkpdWorksheet) => {
    if (regenerating) return;
    setRegenerating(true);
    setFeedback(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        throw new Error('Sesi masuk tidak aktif.');
      }
      const linkedCurr = curriculumItems.find((c) => c.id === item.curriculumItemId);
      const res = await fetch('/api/lkpd/generate', {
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
          kdCode: item.kdCode,
          topicTitle: item.topicTitle,
          competencyBasic: item.competencyBasic,
          indicators: item.indicators,
          subMaterials: linkedCurr?.subMaterials || '',
          allocationJp: linkedCurr?.allocationJp || 6,
          pageRange: item.pageRange,
          bookId: item.bookId,
        }),
      });
      const data = (await res.json()) as GeneratedLkpdApiResponse;
      if (!res.ok || !data.lkpd) {
        throw new Error(data.error || 'Gagal menyusun ulang LKPD.');
      }
      await saveLkpd(
        uid,
        {
          ...item,
          lkpdTitle: data.lkpd.lkpdTitle,
          learningObjectives: data.lkpd.learningObjectives,
          toolsAndMaterials: data.lkpd.toolsAndMaterials,
          workSteps: data.lkpd.workSteps,
          activitiesAndQuestions: data.lkpd.activitiesAndQuestions,
          assessmentRubric: data.lkpd.assessmentRubric,
          estimatedMinutes: data.lkpd.estimatedMinutes,
        },
        item.id
      );
      await onRefreshAll();
      setFeedback({
        type: 'success',
        message: `Isi soal & aktivitas pada "${data.lkpd.lkpdTitle}" berhasil diperbarui.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal memperbarui isi LKPD.',
      });
    } finally {
      setRegenerating(false);
    }
  };

  const filteredCurriculumChoices = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return curriculumItems.filter((c) => {
      if (!q) return true;
      return `${c.topicTitle} ${c.kdCode || ''} ${c.subject} Kelas ${c.gradeLevel}`
        .toLowerCase()
        .includes(q);
    });
  }, [curriculumItems, pickerSearch]);

  return { handleGenerateFromCurriculum, handleRegenerateActive, filteredCurriculumChoices };
}
