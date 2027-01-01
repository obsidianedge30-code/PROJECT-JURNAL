import { useMemo } from 'react';
import { buildChapterSubMaterialPlan, compareCurriculumOrder } from '../../lib/curriculumHelpers';
import type { ClassRoom, CurriculumItem, TeachingJournal, Textbook } from '../../types/pai';

interface UseJournalManagerParams {
  uid: string;
  subjects: string[];
  classes: ClassRoom[];
  journals: TeachingJournal[];
  curriculumItems: CurriculumItem[];
  textbookById: Map<string, Textbook>;
  activeClass: ClassRoom | null;
  activeSubject: string;
  onRefreshAll: () => Promise<void>;
}

import { useJournalFormState } from './useJournalFormState';

import { useJournalActions } from './useJournalActions';

export function useJournalManager({
  uid,
  subjects,
  classes,
  journals,
  curriculumItems,
  textbookById,
  activeClass,
  activeSubject,
  onRefreshAll,
}: UseJournalManagerParams) {
// --- Riwayat Jurnal State & Actions ---
const journalForm = useJournalFormState({ activeClass, activeSubject });
const {
  filterJournalSubject,
  filterJournalClassId,
  filterJournalElement,
  jClassId,
  jSubject,
  jChapterId,
} = journalForm;

const filteredJournals = useMemo(() => {
  return journals.filter((j) => {
    const jSubj = j.subject || subjects[0];
    if (filterJournalSubject !== 'all' && jSubj !== filterJournalSubject) return false;
    if (filterJournalClassId !== 'all' && j.classId !== filterJournalClassId) return false;
    if (filterJournalElement !== 'all' && j.elementPai !== filterJournalElement) return false;
    return true;
  });
}, [journals, filterJournalSubject, filterJournalClassId, filterJournalElement, subjects]);

const jClassObj = useMemo(
  () => classes.find((c) => c.id === jClassId) || classes[0] || null,
  [classes, jClassId]
);

const jAvailableChapters = useMemo(() => {
  return curriculumItems
    .filter((c) => {
      const matchSubj = (c.subject || subjects[0]) === (jSubject || subjects[0]);
      const matchGrade = jClassObj ? c.gradeLevel === jClassObj.gradeLevel : true;
      return matchSubj && matchGrade;
    })
    .sort(compareCurriculumOrder);
}, [curriculumItems, jSubject, subjects, jClassObj]);

const jSelectedChapter = useMemo(
  () => jAvailableChapters.find((c) => c.id === jChapterId) || null,
  [jAvailableChapters, jChapterId]
);

const jChapterSubPlan = useMemo(() => {
  if (!jSelectedChapter) return [];
  const bk = jSelectedChapter.bookId ? textbookById.get(jSelectedChapter.bookId) || null : null;
  return buildChapterSubMaterialPlan(jSelectedChapter, bk);
}, [jSelectedChapter, textbookById]);

const {
  handleDeleteJournalRow,
  handleExportJournalCsv,
  handleSaveJournalModal,
  openEditJournalModal,
  openNewJournalModal,
} = useJournalActions({
  form: journalForm, uid, subjects, classes, activeClass, activeSubject, filteredJournals, onRefreshAll,
});
return {
  ...journalForm,
  filteredJournals,
  jClassObj,
  jAvailableChapters,
  jSelectedChapter,
  jChapterSubPlan,
  openNewJournalModal,
  openEditJournalModal,
  handleSaveJournalModal,
  handleDeleteJournalRow,
  handleExportJournalCsv,
};
}
