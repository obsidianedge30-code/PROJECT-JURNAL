import { useMemo, useState } from 'react';
import type * as React from 'react';
import { buildChapterSubMaterialPlan, compareCurriculumOrder } from '../../lib/curriculumHelpers';
import { downloadCsv } from '../../lib/csvExport';
import { deleteJournal, saveJournal } from '../../lib/firestoreService';
import { getTodayIsoDate } from '../../lib/validation';
import { subjectUsesPaiElements } from '../../types/pai';
import type {
  ClassRoom,
  CurriculumItem,
  ElementPai,
  TeachingJournal,
  Textbook,
} from '../../types/pai';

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
const [filterJournalSubject, setFilterJournalSubject] = useState<string>('all');
const [filterJournalClassId, setFilterJournalClassId] = useState<string>('all');
const [filterJournalElement, setFilterJournalElement] = useState<string>('all');
const [showJournalModal, setShowJournalModal] = useState(false);
const [editingJournal, setEditingJournal] = useState<TeachingJournal | null>(null);
const [jClassId, setJClassId] = useState(activeClass?.id || '');
const [jSubject, setJSubject] = useState(activeSubject);
const [jDate, setJDate] = useState(getTodayIsoDate());
const [jPeriodRange, setJPeriodRange] = useState('Jam ke 1-3');
const [jElementPai, setJElementPai] = useState<ElementPai>("Al-Qur'an dan Hadis");
const [jTopic, setJTopic] = useState('');
const [jObjective, setJObjective] = useState('');
const [jActivities, setJActivities] = useState('');
const [jReflection, setJReflection] = useState('');
const [jFollowUp, setJFollowUp] = useState('');
const [jAttendanceSummary, setJAttendanceSummary] = useState('');
const [jChapterId, setJChapterId] = useState('');
const [jSubIdx, setJSubIdx] = useState<number | null>(null);
const [jSaving, setJSaving] = useState(false);
const [jDeletingId, setJDeletingId] = useState<string | null>(null);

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

const openNewJournalModal = () => {
  setEditingJournal(null);
  setJClassId(activeClass?.id || classes[0]?.id || '');
  const initSubj = filterJournalSubject !== 'all' ? filterJournalSubject : activeSubject;
  setJSubject(initSubj);
  setJDate(getTodayIsoDate());
  setJPeriodRange('Jam ke 1-3');
  setJElementPai(subjectUsesPaiElements(initSubj) ? "Al-Qur'an dan Hadis" : 'Umum');
  setJChapterId('');
  setJSubIdx(null);
  setJTopic('');
  setJObjective('');
  setJActivities('');
  setJReflection('');
  setJFollowUp('');
  setJAttendanceSummary('');
  setShowJournalModal(true);
};

const openEditJournalModal = (item: TeachingJournal) => {
  setEditingJournal(item);
  setJClassId(item.classId);
  setJSubject(item.subject || subjects[0]);
  setJDate(item.date);
  setJPeriodRange(item.periodRange);
  setJElementPai(item.elementPai);
  setJChapterId('');
  setJSubIdx(null);
  setJTopic(item.topic);
  setJObjective(item.learningObjective);
  setJActivities(item.activities);
  setJReflection(item.reflection || '');
  setJFollowUp(item.followUp || '');
  setJAttendanceSummary(item.attendanceSummary || '');
  setShowJournalModal(true);
};

const handleSaveJournalModal = async (e: React.FormEvent) => {
  e.preventDefault();
  const cls = classes.find((c) => c.id === jClassId);
  if (!cls || !jTopic.trim() || !jObjective.trim() || !jActivities.trim() || jSaving) return;
  setJSaving(true);
  try {
    const usesEl = subjectUsesPaiElements(jSubject || subjects[0]);
    await saveJournal(
      uid,
      {
        classId: cls.id,
        className: cls.name,
        subject: jSubject || subjects[0],
        date: jDate,
        periodRange: jPeriodRange.trim() || 'Jam ke 1-3',
        elementPai: usesEl ? (jElementPai === 'Umum' ? "Al-Qur'an dan Hadis" : jElementPai) : 'Umum',
        topic: jTopic.trim(),
        learningObjective: jObjective.trim(),
        activities: jActivities.trim(),
        reflection: jReflection.trim(),
        followUp: jFollowUp.trim(),
        attendanceSummary: jAttendanceSummary.trim(),
      },
      editingJournal?.id
    );
    await onRefreshAll();
    setShowJournalModal(false);
  } finally {
    setJSaving(false);
  }
};

const handleDeleteJournalRow = async (id: string) => {
  if (jDeletingId) return;
  setJDeletingId(id);
  try {
    await deleteJournal(id);
    await onRefreshAll();
  } finally {
    setJDeletingId(null);
  }
};

const handleExportJournalCsv = () => {
  downloadCsv(
    'Jurnal_Mengajar_SMP.csv',
    [
      'Tanggal',
      'Mata Pelajaran',
      'Kelas',
      'Jam Pelajaran',
      'Elemen / Fokus Materi',
      'Materi Pokok',
      'Tujuan Pembelajaran',
      'Kegiatan Pembelajaran',
      'Ringkasan Absensi',
      'Refleksi',
      'Tindak Lanjut',
    ],
    filteredJournals.map((j) => {
      const jSubj = j.subject || subjects[0];
      const showEl = subjectUsesPaiElements(jSubj) && j.elementPai !== 'Umum';
      return [
        j.date,
        jSubj,
        j.className,
        j.periodRange,
        showEl ? j.elementPai : '-',
        j.topic,
        j.learningObjective,
        j.activities,
        j.attendanceSummary || '-',
        j.reflection || '-',
        j.followUp || '-',
      ];
    })
  );
};
return {
  filterJournalSubject,
  setFilterJournalSubject,
  filterJournalClassId,
  setFilterJournalClassId,
  filterJournalElement,
  setFilterJournalElement,
  showJournalModal,
  setShowJournalModal,
  editingJournal,
  jClassId,
  setJClassId,
  jSubject,
  setJSubject,
  jDate,
  setJDate,
  jPeriodRange,
  setJPeriodRange,
  jElementPai,
  setJElementPai,
  jTopic,
  setJTopic,
  jObjective,
  setJObjective,
  jActivities,
  setJActivities,
  jReflection,
  setJReflection,
  jFollowUp,
  setJFollowUp,
  jAttendanceSummary,
  setJAttendanceSummary,
  jChapterId,
  setJChapterId,
  jSubIdx,
  setJSubIdx,
  jSaving,
  jDeletingId,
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
