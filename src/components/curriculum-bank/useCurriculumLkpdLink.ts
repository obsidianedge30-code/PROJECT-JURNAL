import type { Dispatch, SetStateAction } from 'react';
import { auth } from '../../lib/firebase';
import { downloadCsv } from '../../lib/csvExport';
import { saveLkpd } from '../../lib/firestoreService';
import { subjectUsesPaiElements } from '../../types/pai';
import type { CurriculumItem, LkpdWorksheet } from '../../types/pai';

interface UseCurriculumLkpdLinkParams {
  uid: string;
  subjects: string[];
  lkpds: LkpdWorksheet[];
  filteredItems: CurriculumItem[];
  onRefreshAll: () => Promise<void>;
  onOpenLkpd: (options: { lkpdId: string; bookId?: string }) => void;
  generatingLkpdId: string | null;
  setGeneratingLkpdId: Dispatch<SetStateAction<string | null>>;
  setFeedback: Dispatch<SetStateAction<string | null>>;
}

export function useCurriculumLkpdLink(params: UseCurriculumLkpdLinkParams) {
  const { uid, subjects, lkpds, filteredItems, onRefreshAll, onOpenLkpd, generatingLkpdId, setGeneratingLkpdId, setFeedback } = params;
const findLinkedLkpd = (item: CurriculumItem): LkpdWorksheet | undefined => {
  return (
    lkpds.find((l) => l.curriculumItemId === item.id) ||
    lkpds.find(
      (l) =>
        l.topicTitle === item.topicTitle &&
        l.gradeLevel === item.gradeLevel &&
        l.subject === (item.subject || subjects[0])
    )
  );
};

const handleOpenOrGenerateLkpd = async (item: CurriculumItem) => {
  const existing = findLinkedLkpd(item);
  if (existing) {
    onOpenLkpd({ lkpdId: existing.id, bookId: existing.bookId || undefined });
    return;
  }
  if (generatingLkpdId) return;
  setGeneratingLkpdId(item.id);
  setFeedback(null);
  try {
    const token = await auth.currentUser?.getIdToken();
    if (!token) {
      setFeedback('Sesi login tidak aktif. Silakan masuk ulang.');
      return;
    }
    const res = await fetch('/api/lkpd/generate', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        subject: item.subject || subjects[0],
        gradeLevel: item.gradeLevel,
        semester: item.semester,
        elementPai: item.elementPai,
        kdCode: item.kdCode,
        topicTitle: item.topicTitle,
        competencyBasic: item.competencyBasic,
        indicators: item.indicators,
        subMaterials: item.subMaterials,
        allocationJp: item.allocationJp,
        pageRange: item.pageRange,
        bookId: item.bookId,
      }),
    });
    const data = (await res.json()) as {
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
    };
    if (!res.ok || !data.lkpd) {
      setFeedback(data.error || 'Gagal menyusun LKPD.');
      return;
    }
    const newId = await saveLkpd(uid, {
      subject: item.subject || subjects[0],
      gradeLevel: item.gradeLevel,
      semester: item.semester,
      elementPai: item.elementPai,
      kdCode: item.kdCode || '',
      topicTitle: item.topicTitle,
      lkpdTitle: data.lkpd.lkpdTitle,
      competencyBasic: item.competencyBasic,
      indicators: item.indicators,
      learningObjectives: data.lkpd.learningObjectives,
      toolsAndMaterials: data.lkpd.toolsAndMaterials,
      workSteps: data.lkpd.workSteps,
      activitiesAndQuestions: data.lkpd.activitiesAndQuestions,
      assessmentRubric: data.lkpd.assessmentRubric,
      estimatedMinutes: data.lkpd.estimatedMinutes,
      bookId: item.bookId || '',
      curriculumItemId: item.id,
      pageRange: item.pageRange || '',
    });
    await onRefreshAll();
    onOpenLkpd({ lkpdId: newId, bookId: item.bookId || undefined });
  } finally {
    setGeneratingLkpdId(null);
  }
};

const handleExportCsv = () => {
  const headers = [
    'Mata Pelajaran',
    'Kelas',
    'Semester',
    'Elemen',
    'Kode KD/CP',
    'Alokasi (JP)',
    'Materi Pokok',
    'Sub-Materi',
    'Kompetensi Dasar (KD)',
    'Indikator Pencapaian Kompetensi (IPK)',
  ];
  const rows = filteredItems.map((item) => [
    item.subject,
    `Kelas ${item.gradeLevel}`,
    item.semester,
    subjectUsesPaiElements(item.subject) && item.elementPai !== 'Umum' ? item.elementPai : '-',
    item.kdCode || '',
    item.allocationJp,
    item.topicTitle,
    item.subMaterials || '',
    item.competencyBasic,
    item.indicators,
  ]);
  downloadCsv('Bank_Materi_KD_IPK.csv', headers, rows);
};

  return {
    findLinkedLkpd,
    handleOpenOrGenerateLkpd,
    handleExportCsv,
  };
}
