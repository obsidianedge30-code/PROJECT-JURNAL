import { useEffect, useMemo, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import {
  buildChapterSubMaterialPlan,
  parseChapterSubMaterials,
  resolveNextSubMaterialTopic,
} from '../../lib/curriculumHelpers';
import {
  deleteAttendanceSession,
  deleteJournal,
  fetchAttendanceEntries,
  saveAttendanceSessionAndEntries,
  upsertLinkedJournal,
} from '../../lib/firestoreService';
import { formatIndonesianDate, getTodayIsoDate } from '../../lib/validation';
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
  onRefreshAll: () => Promise<void>;
}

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
  onRefreshAll,
}: UseSessionFormParams) {
// --- Catat Pertemuan (Absensi + Jurnal Terpadu) State ---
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

// Selected Chapter & its EXCLUSIVE sub-materials
const selectedChapter = useMemo(
  () => availableChapters.find((c) => c.id === selectedChapterId) || null,
  [availableChapters, selectedChapterId]
);

const selectedBook = useMemo(
  () => (selectedChapter?.bookId ? textbookById.get(selectedChapter.bookId) || null : null),
  [selectedChapter, textbookById]
);

const chapterSubPlan = useMemo(() => {
  if (!selectedChapter) return [];
  return buildChapterSubMaterialPlan(selectedChapter, selectedBook);
}, [selectedChapter, selectedBook]);

// Apply external preset from CurriculumBank / TextbookLibrary
useEffect(() => {
  if (!presetCurriculumItem) return;
  setSubView('catat');
  setActiveSessionId('new');
  setSelectedChapterId(presetCurriculumItem.id);
  const subs = parseChapterSubMaterials(presetCurriculumItem);
  const firstPlan = buildChapterSubMaterialPlan(
    presetCurriculumItem,
    presetCurriculumItem.bookId ? textbookById.get(presetCurriculumItem.bookId) : null
  )[0];
  setSelectedSubIdx(0);
  const chTag = presetCurriculumItem.kdCode ? `${presetCurriculumItem.kdCode}: ` : '';
  setTopic(subs[0] ? `${chTag}${subs[0]}`.slice(0, 160) : presetCurriculumItem.topicTitle);
  const nextTopicVal = resolveNextSubMaterialTopic(
    availableChapters,
    presetCurriculumItem,
    0
  );
  setNextTopic(nextTopicVal);
  if (subjectUsesPaiElements(presetCurriculumItem.subject)) {
    setElementPai(
      presetCurriculumItem.elementPai === 'Umum'
        ? "Al-Qur'an dan Hadis"
        : presetCurriculumItem.elementPai
    );
  } else {
    setElementPai('Umum');
  }
  const firstInd = presetCurriculumItem.indicators
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(' ');
  setLearningObjective((firstInd || presetCurriculumItem.competencyBasic).slice(0, 500));
  setActivities(firstPlan?.activityHint || '');
  onClearPreset?.();
}, [presetCurriculumItem, availableChapters, textbookById, onClearPreset, setSubView]);

// Reset chapter selection if activeClass or activeSubject changes and current chapter doesn't match
useEffect(() => {
  if (selectedChapterId && !availableChapters.some((c) => c.id === selectedChapterId)) {
    setSelectedChapterId('');
    setSelectedSubIdx(null);
  }
}, [availableChapters, selectedChapterId]);

const handleSelectChapter = (chapterId: string) => {
  setSelectedChapterId(chapterId);
  setSelectedSubIdx(null);
  const ch = availableChapters.find((c) => c.id === chapterId);
  if (!ch) return;

  if (subjectUsesPaiElements(activeSubject)) {
    setElementPai(ch.elementPai === 'Umum' ? "Al-Qur'an dan Hadis" : ch.elementPai);
  } else {
    setElementPai('Umum');
  }

  // Automatically pre-select the 1st sub-material of this Bab if teacher hasn't typed a custom topic
  const plans = buildChapterSubMaterialPlan(
    ch,
    ch.bookId ? textbookById.get(ch.bookId) || null : null
  );
  if (plans.length > 0) {
    applySubMaterial(ch, 0, plans[0]);
  }
};

const applySubMaterial = (
  ch: CurriculumItem,
  zeroIndex: number,
  planItem?: ReturnType<typeof buildChapterSubMaterialPlan>[number]
) => {
  const plan =
    planItem ||
    buildChapterSubMaterialPlan(ch, ch.bookId ? textbookById.get(ch.bookId) || null : null)[
      zeroIndex
    ];
  if (!plan) return;
  setSelectedSubIdx(zeroIndex);
  setTopic(plan.fullTopic);
  const nextPlanText = resolveNextSubMaterialTopic(availableChapters, ch, zeroIndex);
  setNextTopic(nextPlanText);

  const indLines = (ch.indicators || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const matchedInd = indLines[zeroIndex] || indLines.slice(0, 2).join(' ') || ch.competencyBasic;
  setLearningObjective(matchedInd.slice(0, 500));
  setActivities(plan.activityHint);
};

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

const counts = useMemo(() => {
  let H = 0;
  let S = 0;
  let I = 0;
  let A = 0;
  classStudents.forEach((s) => {
    const st = statusMap[s.id] || 'H';
    if (st === 'H') H += 1;
    else if (st === 'S') S += 1;
    else if (st === 'I') I += 1;
    else A += 1;
  });
  return { H, S, I, A };
}, [classStudents, statusMap]);

const handleMarkAllStatus = (status: AttendanceStatus) => {
  const next: Record<string, AttendanceStatus> = {};
  classStudents.forEach((s) => {
    next[s.id] = status;
  });
  setStatusMap(next);
};

const previousSession =
  activeSessionId === 'new' && classSessions.length > 0 ? classSessions[0] ?? null : null;

const handleCopyPreviousAttendance = async () => {
  if (!previousSession || copyingPrevious) return;
  setCopyingPrevious(true);
  setSavedNotice(null);
  try {
    const entries = await fetchAttendanceEntries(uid, previousSession.id);
    const nextStatus: Record<string, AttendanceStatus> = {};
    const nextNotes: Record<string, string> = {};
    classStudents.forEach((s) => {
      nextStatus[s.id] = 'H';
    });
    entries.forEach((e) => {
      nextStatus[e.studentId] = e.status;
      nextNotes[e.studentId] = e.note || '';
    });
    setStatusMap(nextStatus);
    setNoteMap(nextNotes);
    setSavedNotice({
      type: 'success',
      text: `Presensi disalin dari Pertemuan ke-${previousSession.meetingNumber} (${formatIndonesianDate(previousSession.date)}). Periksa kembali, lalu simpan.`,
    });
  } catch {
    setSavedNotice({
      type: 'error',
      text: 'Gagal menyalin presensi pertemuan sebelumnya. Silakan coba lagi.',
    });
  } finally {
    setCopyingPrevious(false);
  }
};

const handleSaveUnified = async (alsoSaveJournal: boolean) => {
  if (!activeClass || !activeClass.id || classStudents.length === 0) {
    setSavedNotice({
      type: 'error',
      text: 'Silakan pilih kelas yang sudah memiliki daftar siswa terlebih dahulu.',
    });
    return;
  }
  setSaving(true);
  setSavedNotice(null);
  try {
    const savedSessionId = await saveAttendanceSessionAndEntries(
      uid,
      {
        classId: activeClass.id,
        className: activeClass.name,
        subject: activeSubject,
        date,
        meetingNumber: Number(meetingNumber) || 1,
        presentCount: counts.H,
        sickCount: counts.S,
        permitCount: counts.I,
        absentCount: counts.A,
        notes: sessionNotes.trim(),
        topic: topic.trim(),
        nextTopic: nextTopic.trim(),
      },
      classStudents.map((s) => ({
        studentId: s.id,
        studentName: s.name,
        status: statusMap[s.id] || 'H',
        note: noteMap[s.id] || '',
      })),
      activeSessionId === 'new' ? undefined : activeSessionId,
      existingEntryIds
    );

    if (alsoSaveJournal) {
      const resolvedTopic = (
        topic.trim() ||
        (sessionNotes.trim()
          ? `Pertemuan ${meetingNumber}: ${sessionNotes.trim()}`
          : `Pertemuan ${meetingNumber} · ${activeSubject}`)
      ).slice(0, 160);
      const resolvedObjective = (
        learningObjective.trim() ||
        `Peserta didik memahami dan mempraktikkan materi "${resolvedTopic}".`
      ).slice(0, 500);
      const resolvedActivities = (
        activities.trim() ||
        `1. Pembukaan, doa, & presensi (Hadir: ${counts.H}, Sakit: ${counts.S}, Izin: ${counts.I}, Alpa: ${counts.A}).\n2. Penyampaian & diskusi materi "${resolvedTopic}".\n3. Latihan, penguatan, & doa penutup.`
      ).slice(0, 1000);
      const followUpText = nextTopic.trim()
        ? `Materi pertemuan berikutnya: ${nextTopic.trim()}`.slice(0, 400)
        : 'Penguatan materi dan persiapan pertemuan selanjutnya.';

      const linkedId = `jrn_${savedSessionId}`;
      const alreadyExists = journals.some((j) => j.id === linkedId);
      const usesEl = subjectUsesPaiElements(activeSubject);

      await upsertLinkedJournal(
        uid,
        linkedId,
        {
          classId: activeClass.id,
          className: activeClass.name,
          subject: activeSubject,
          date,
          periodRange: periodRange.trim() || `Pertemuan ke-${meetingNumber}`,
          elementPai: usesEl ? (elementPai === 'Umum' ? "Al-Qur'an dan Hadis" : elementPai) : 'Umum',
          topic: resolvedTopic,
          learningObjective: resolvedObjective,
          activities: resolvedActivities,
          reflection:
            sessionNotes.trim() ||
            reflection.trim() ||
            'Pembelajaran berjalan tertib dan kondusif.',
          followUp: followUpText,
          attendanceSummary: `H: ${counts.H} · S: ${counts.S} · I: ${counts.I} · A: ${counts.A}`,
        },
        alreadyExists
      );
    }

    await onRefreshAll();
    setActiveSessionId(savedSessionId);
    setSavedNotice({
      type: 'success',
      text: alsoSaveJournal
        ? `Absensi & Jurnal Mengajar ${activeSubject} Kelas ${activeClass.name} (${formatIndonesianDate(date)}) berhasil disimpan dan tersinkron otomatis.`
        : `Absensi ${activeSubject} Kelas ${activeClass.name} (${formatIndonesianDate(date)}) berhasil disimpan.`,
    });
  } catch (err) {
    setSavedNotice({
      type: 'error',
      text: `Gagal menyimpan: ${err instanceof Error ? err.message : 'Kendala akses database.'}`,
    });
  } finally {
    setSaving(false);
  }
};

const handleDeleteSession = async (sessionId: string) => {
  if (deletingSessionId) return;
  setDeletingSessionId(sessionId);
  try {
    await deleteAttendanceSession(uid, sessionId);
    const linkedId = `jrn_${sessionId}`;
    if (journals.some((j) => j.id === linkedId)) {
      await deleteJournal(linkedId).catch(() => undefined);
    }
    if (activeSessionId === sessionId) {
      setActiveSessionId('new');
    }
    setConfirmDeleteSessionId(null);
    await onRefreshAll();
  } finally {
    setDeletingSessionId(null);
  }
};
return {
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
  copyingPrevious,
  savedNotice,
  setSavedNotice,
  confirmDeleteSessionId,
  setConfirmDeleteSessionId,
  deletingSessionId,
  selectedChapter,
  selectedBook,
  chapterSubPlan,
  handleSelectChapter,
  applySubMaterial,
  resetFormFieldsForNew,
  counts,
  handleMarkAllStatus,
  previousSession,
  handleCopyPreviousAttendance,
  handleSaveUnified,
  handleDeleteSession,
};
}
