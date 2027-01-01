import { useEffect, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { buildChapterSubMaterialPlan } from '../../lib/curriculumHelpers';
import { fetchAttendanceEntries } from '../../lib/firestoreService';
import { getTodayIsoDate } from '../../lib/validation';
import { subjectUsesPaiElements } from '../../types/pai';
import type {
  AttendanceSession,
  AttendanceStatus,
  ClassRoom,
  CurriculumItem,
  ElementPai,
  Student,
  TeachingJournal,
  Textbook,
} from '../../types/pai';


interface UseSessionFormParams {
  uid: string;
  activeClass: ClassRoom | null;
  activeSubject: string;
  classStudents: Student[];
  classSessions: AttendanceSession[];
  journals: TeachingJournal[];
  availableChapters: CurriculumItem[];
  textbookById: Map<string, Textbook>;
  presetCurriculumItem?: CurriculumItem | null;
  onClearPreset?: () => void;
  setSubView: Dispatch<SetStateAction<'catat' | 'riwayat' | 'rekap'>>;
}


import { useSessionChapter } from './useSessionChapter';

export function useSessionForm({
  uid,
  activeClass,
  activeSubject,
  classStudents,
  classSessions,
  journals,
  availableChapters,
  textbookById,
  presetCurriculumItem,
  onClearPreset,
  setSubView,
}: UseSessionFormParams) {
const [activeSessionId, setActiveSessionId] = useState<string>('new');
const [date, setDate] = useState(getTodayIsoDate());
const [meetingNumber, setMeetingNumber] = useState('1');
const [periodRange, setPeriodRange] = useState('Jam ke 1-3');
const [selectedChapterId, setSelectedChapterId] = useState<string>('');
const [selectedSubIdx, setSelectedSubIdx] = useState<number | null>(null);

const [elementPai, setElementPai] = useState<ElementPai>(
  subjectUsesPaiElements(activeSubject) ? "Al-Qur'an dan Hadis" : 'Umum'
);
const [topic, setTopic] = useState('');
const [nextTopic, setNextTopic] = useState('');
const [learningObjective, setLearningObjective] = useState('');
const [activities, setActivities] = useState('');
const [reflection, setReflection] = useState('');
const [sessionNotes, setSessionNotes] = useState('');

const [statusMap, setStatusMap] = useState<Record<string, AttendanceStatus>>({});
const [noteMap, setNoteMap] = useState<Record<string, string>>({});
const [existingEntryIds, setExistingEntryIds] = useState<Set<string>>(new Set());
const [loadingEntries, setLoadingEntries] = useState(false);
const [saving, setSaving] = useState(false);
const [copyingPrevious, setCopyingPrevious] = useState(false);
const [savedNotice, setSavedNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(
  null
);
const [confirmDeleteSessionId, setConfirmDeleteSessionId] = useState<string | null>(null);
const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);

const chapter = useSessionChapter({
  availableChapters, activeSubject, textbookById, selectedChapterId, presetCurriculumItem, onClearPreset, setSubView,
  setActiveSessionId, setSelectedChapterId, setSelectedSubIdx, setTopic, setNextTopic, setElementPai,
  setLearningObjective, setActivities,
});

// Auto-increment meeting number for new sessions.
// Depend on primitive derivations so the effect only reruns when the
// relevant values actually change, not on every data refresh.
const activeClassId = activeClass?.id;
const hasClassSessions = classSessions.length > 0;
const maxMeetingNumber = classSessions.reduce((max, s) => Math.max(max, s.meetingNumber), 0);

useEffect(() => {
  if (!activeClassId) return;
  if (hasClassSessions && activeSessionId === 'new') {
    setMeetingNumber(String(maxMeetingNumber + 1));
  } else if (!hasClassSessions) {
    setMeetingNumber('1');
  }
}, [activeClassId, activeSubject, hasClassSessions, maxMeetingNumber, activeSessionId]);

const resetFormFieldsForNew = () => {
  setSelectedChapterId('');
  setSelectedSubIdx(null);
  setTopic('');
  setNextTopic('');
  setLearningObjective('');
  setActivities('');
  setReflection('');
  setSessionNotes('');
  setElementPai(subjectUsesPaiElements(activeSubject) ? "Al-Qur'an dan Hadis" : 'Umum');
};

// Load attendance entries + linked journal when selecting a session

useEffect(() => {
  if (!activeClass) return;
  if (activeSessionId === 'new') {
    const initStatus: Record<string, AttendanceStatus> = {};
    classStudents.forEach((s) => {
      initStatus[s.id] = 'H';
    });
    setStatusMap(initStatus);
    setNoteMap({});
    setExistingEntryIds(new Set());
    setDate(getTodayIsoDate());
    setPeriodRange('Jam ke 1-3');
    if (!presetCurriculumItem) {
      setSelectedChapterId('');
      setSelectedSubIdx(null);
      setTopic('');
      setNextTopic('');
      setLearningObjective('');
      setActivities('');
      setReflection('');
      setSessionNotes('');
      setElementPai(subjectUsesPaiElements(activeSubject) ? "Al-Qur'an dan Hadis" : 'Umum');
    }
    return;
  }

  const found = classSessions.find((s) => s.id === activeSessionId);
  if (!found) {
    setActiveSessionId('new');
    return;
  }

  setDate(found.date);
  setMeetingNumber(String(found.meetingNumber));
  setSessionNotes(found.notes || '');
  setTopic(found.topic || '');
  setNextTopic(found.nextTopic || '');

  // Try to match found.topic back to a chapter + sub-material for clean highlighting
  let matchedChapId = '';
  let matchedSub: number | null = null;
  if (found.topic) {
    for (const ch of availableChapters) {
      const bk = ch.bookId ? textbookById.get(ch.bookId) || null : null;
      const plans = buildChapterSubMaterialPlan(ch, bk);
      const subIdx = plans.findIndex((p) => p.fullTopic === found.topic);
      if (subIdx >= 0) {
        matchedChapId = ch.id;
        matchedSub = subIdx;
        break;
      }
    }
  }
  setSelectedChapterId(matchedChapId);
  setSelectedSubIdx(matchedSub);

  const linkedJournal = journals.find((j) => j.id === `jrn_${found.id}`);
  if (linkedJournal) {
    setPeriodRange(linkedJournal.periodRange || 'Jam ke 1-3');
    setElementPai(linkedJournal.elementPai);
    setLearningObjective(linkedJournal.learningObjective || '');
    setActivities(linkedJournal.activities || '');
    setReflection(linkedJournal.reflection || '');
    if (!found.notes && linkedJournal.reflection && linkedJournal.reflection !== 'Pembelajaran berjalan tertib dan kondusif.') {
      setSessionNotes(linkedJournal.reflection);
    }
  }

  let cancelled = false;
  setLoadingEntries(true);
  fetchAttendanceEntries(uid, found.id)
    .then((entries) => {
      if (cancelled) return;
      const nextStatus: Record<string, AttendanceStatus> = {};
      const nextNotes: Record<string, string> = {};
      const ids = new Set<string>();
      classStudents.forEach((s) => {
        nextStatus[s.id] = 'H';
      });
      entries.forEach((e) => {
        nextStatus[e.studentId] = e.status;
        nextNotes[e.studentId] = e.note || '';
        ids.add(e.id);
      });
      setStatusMap(nextStatus);
      setNoteMap(nextNotes);
      setExistingEntryIds(ids);
    })
    .finally(() => {
      if (!cancelled) setLoadingEntries(false);
    });

  return () => {
    cancelled = true;
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- intentionally keyed on primitive ids/lengths; full objects would refetch entries and reset the form on every data refresh
}, [activeSessionId, activeClass?.id, activeSubject, uid, classStudents.length]);

return {
    ...chapter,
  activeSessionId,
  setActiveSessionId,
  date,
  setDate,
  meetingNumber,
  setMeetingNumber,
  periodRange,
  setPeriodRange,
  selectedChapterId,
  setSelectedChapterId,
  selectedSubIdx,
  setSelectedSubIdx,
  elementPai,
  setElementPai,
  topic,
  setTopic,
  nextTopic,
  setNextTopic,
  learningObjective,
  setLearningObjective,
  activities,
  setActivities,
  reflection,
  setReflection,
  sessionNotes,
  setSessionNotes,
  statusMap,
  setStatusMap,
  noteMap,
  setNoteMap,
  existingEntryIds,
  loadingEntries,
  saving,
  setSaving,
  copyingPrevious,
  setCopyingPrevious,
  savedNotice,
  setSavedNotice,
  confirmDeleteSessionId,
  setConfirmDeleteSessionId,
  deletingSessionId,
  setDeletingSessionId,
  resetFormFieldsForNew,
};
}
