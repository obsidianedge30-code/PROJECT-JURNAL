import { useEffect, useMemo, useState } from 'react';
import {
  ClipboardCheck,
} from 'lucide-react';
import { downloadCsv } from '../lib/csvExport';
import {
  buildChapterSubMaterialPlan,
  compareCurriculumOrder,
  parseChapterSubMaterials,
  resolveNextSubMaterialTopic,
} from '../lib/curriculumHelpers';
import {
  deleteAttendanceSession,
  deleteJournal,
  fetchAllAttendanceEntriesForClass,
  fetchAttendanceEntries,
  saveAttendanceSessionAndEntries,
  saveJournal,
  upsertLinkedJournal,
} from '../lib/firestoreService';
import { getSubjectTheme } from '../lib/subjectTheme';
import { AttendanceHeader } from './attendance-journal/AttendanceHeader';
import { AttendanceRekapView } from './attendance-journal/AttendanceRekapView';
import { JournalFormModal } from './attendance-journal/JournalFormModal';
import { JournalHistoryView } from './attendance-journal/JournalHistoryView';
import { SessionSidebar } from './attendance-journal/SessionSidebar';
import { SessionWorkspace } from './attendance-journal/SessionWorkspace';
import { PrintableAttendanceSheet } from './attendance-journal/PrintableAttendanceSheet';
import { formatIndonesianDate, getTodayIsoDate } from '../lib/validation';
import {
  subjectUsesPaiElements,
  type AttendanceEntry,
  type AttendanceSession,
  type AttendanceStatus,
  type ClassRoom,
  type CurriculumItem,
  type ElementPai,
  type Student,
  type TeachingJournal,
  type Textbook,
} from '../types/pai';

interface AttendanceJournalViewProps {
  uid: string;
  subjects: string[];
  classes: ClassRoom[];
  students: Student[];
  sessions: AttendanceSession[];
  journals: TeachingJournal[];
  curriculumItems: CurriculumItem[];
  textbooks: Textbook[];
  selectedClassId: string;
  selectedSubject: string;
  initialSubView?: 'catat' | 'riwayat' | 'rekap';
  presetCurriculumItem?: CurriculumItem | null;
  onClearPreset?: () => void;
  onSelectClass: (classId: string) => void;
  onSelectSubject: (subject: string) => void;
  onRefreshAll: () => Promise<void>;
}

export function AttendanceJournalView({
  uid,
  subjects,
  classes,
  students,
  sessions,
  journals,
  curriculumItems,
  textbooks,
  selectedClassId,
  selectedSubject,
  initialSubView,
  presetCurriculumItem,
  onClearPreset,
  onSelectClass,
  onSelectSubject,
  onRefreshAll,
}: AttendanceJournalViewProps) {
  const activeSubject = subjects.includes(selectedSubject) ? selectedSubject : subjects[0];
  const subjectTheme = getSubjectTheme(activeSubject, subjects);

  const activeClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) || classes[0] || null,
    [classes, selectedClassId]
  );

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.classId === activeClass?.id)
        .sort((a, b) => a.orderIndex - b.orderIndex || a.name.localeCompare(b.name)),
    [students, activeClass]
  );

  const classSessions = useMemo(
    () =>
      sessions
        .filter((s) => s.classId === activeClass?.id && (s.subject || subjects[0]) === activeSubject)
        .sort((a, b) => b.meetingNumber - a.meetingNumber || b.date.localeCompare(a.date)),
    [sessions, activeClass, activeSubject, subjects]
  );

  const textbookById = useMemo(() => {
    const map = new Map<string, Textbook>();
    textbooks.forEach((b) => map.set(b.id, b));
    return map;
  }, [textbooks]);

  // Naturally sorted chapters strictly scoped to activeClass gradeLevel & activeSubject
  const availableChapters = useMemo(() => {
    return curriculumItems
      .filter((c) => {
        const matchSubject = (c.subject || subjects[0]) === activeSubject;
        const matchGrade = activeClass ? c.gradeLevel === activeClass.gradeLevel : true;
        return matchSubject && matchGrade;
      })
      .sort(compareCurriculumOrder);
  }, [curriculumItems, activeSubject, subjects, activeClass]);

  // Sub-view mode
  const [subView, setSubView] = useState<'catat' | 'riwayat' | 'rekap'>(initialSubView || 'catat');

  useEffect(() => {
    if (initialSubView) setSubView(initialSubView);
  }, [initialSubView]);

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
  }, [presetCurriculumItem, availableChapters, textbookById, onClearPreset]);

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

  // --- Rekap Kehadiran Siswa State ---
  const [rekapEntries, setRekapEntries] = useState<AttendanceEntry[]>([]);
  const [loadingRekap, setLoadingRekap] = useState(false);
  const [rekapMonth, setRekapMonth] = useState<string>('ALL');

  useEffect(() => {
    if (subView !== 'rekap' || !activeClass) return;
    let cancelled = false;
    setLoadingRekap(true);
    fetchAllAttendanceEntriesForClass(uid, activeClass.id)
      .then((entries) => {
        if (!cancelled) setRekapEntries(entries);
      })
      .finally(() => {
        if (!cancelled) setLoadingRekap(false);
      });
    return () => {
      cancelled = true;
    };
  }, [subView, activeClass, activeSubject, uid, sessions]);

  const rekapMonths = useMemo(() => {
    const months = new Set<string>();
    classSessions.forEach((s) => {
      if (s.date) months.add(s.date.slice(0, 7));
    });
    return [...months].sort().reverse();
  }, [classSessions]);

  const effectiveRekapMonth =
    rekapMonth !== 'ALL' && rekapMonths.includes(rekapMonth) ? rekapMonth : 'ALL';

  const rekapFilteredSessions = useMemo(
    () =>
      effectiveRekapMonth === 'ALL'
        ? classSessions
        : classSessions.filter((s) => s.date.startsWith(effectiveRekapMonth)),
    [classSessions, effectiveRekapMonth],
  );

  const rekapRows = useMemo(() => {
    const validSessionIds = new Set(rekapFilteredSessions.map((s) => s.id));
    const subjectEntries = rekapEntries.filter((e) => validSessionIds.has(e.sessionId));
    return classStudents.map((stu, idx) => {
      const stuEntries = subjectEntries.filter((e) => e.studentId === stu.id);
      const h = stuEntries.filter((e) => e.status === 'H').length;
      const s = stuEntries.filter((e) => e.status === 'S').length;
      const i = stuEntries.filter((e) => e.status === 'I').length;
      const a = stuEntries.filter((e) => e.status === 'A').length;
      const total = stuEntries.length;
      const pct = total > 0 ? Math.round((h / total) * 100) : 0;
      return { idx: idx + 1, student: stu, h, s, i, a, total, pct };
    });
  }, [classStudents, rekapEntries, rekapFilteredSessions]);

  const handleExportRekapCsv = () => {
    if (!activeClass) return;
    const safeSubject = activeSubject.replace(/[^a-zA-Z0-9]+/g, '_');
    downloadCsv(
      `Rekap_Absensi_${safeSubject}_${activeClass.name}${effectiveRekapMonth !== 'ALL' ? `_${effectiveRekapMonth}` : ''}.csv`,
      [
        'No',
        'NIS',
        'Nama Siswa',
        'L/P',
        'Mata Pelajaran',
        'Hadir',
        'Sakit',
        'Izin',
        'Alpa',
        'Total Pertemuan',
        'Persentase Hadir (%)',
      ],
      rekapRows.map((r) => [
        r.idx,
        r.student.nis || '-',
        r.student.name,
        r.student.gender,
        activeSubject,
        r.h,
        r.s,
        r.i,
        r.a,
        r.total,
        r.pct,
      ])
    );
  };

  return (
    <>
    <div className="space-y-6 print:hidden">
      <AttendanceHeader
        activeClass={activeClass}
        activeSubject={activeSubject}
        classes={classes}
        journals={journals}
        onSelectClass={onSelectClass}
        onSelectSubject={onSelectSubject}
        setActiveSessionId={setActiveSessionId}
        setSavedNotice={setSavedNotice}
        setSelectedChapterId={setSelectedChapterId}
        setSelectedSubIdx={setSelectedSubIdx}
        setSubView={setSubView}
        subView={subView}
        subjects={subjects}
      />
      {/* SUBVIEW 1: CATAT PERTEMUAN TERPADU */}
      {subView === 'catat' && (
        <>
          {!activeClass || classStudents.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
              <ClipboardCheck className="w-9 h-9 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-700">
                {!activeClass
                  ? 'Belum ada kelas terdaftar.'
                  : `Kelas ${activeClass.name} belum memiliki daftar siswa.`}
              </p>
              <p className="text-xs text-slate-500">
                Silakan tambahkan kelas dan nama siswa di menu Kelas &amp; Siswa terlebih dahulu.
              </p>
            </div>
          ) : (
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              {/* Session History Sidebar */}
              <SessionSidebar
                activeClass={activeClass}
                activeSessionId={activeSessionId}
                activeSubject={activeSubject}
                classSessions={classSessions}
                confirmDeleteSessionId={confirmDeleteSessionId}
                deletingSessionId={deletingSessionId}
                handleDeleteSession={handleDeleteSession}
                journals={journals}
                resetFormFieldsForNew={resetFormFieldsForNew}
                setActiveSessionId={setActiveSessionId}
                setConfirmDeleteSessionId={setConfirmDeleteSessionId}
                setSavedNotice={setSavedNotice}
                subjectTheme={subjectTheme}
              />
              {/* Unified Attendance + Journal Workspace */}
              <SessionWorkspace
                activeClass={activeClass}
                activeSessionId={activeSessionId}
                activeSubject={activeSubject}
                applySubMaterial={applySubMaterial}
                availableChapters={availableChapters}
                chapterSubPlan={chapterSubPlan}
                classStudents={classStudents}
                counts={counts}
                date={date}
                onMarkAllStatus={handleMarkAllStatus}
                copyingPrevious={copyingPrevious}
                onCopyPreviousAttendance={handleCopyPreviousAttendance}
                previousSessionLabel={
                  previousSession
                    ? `Pertemuan ke-${previousSession.meetingNumber} · ${formatIndonesianDate(previousSession.date)}`
                    : null
                }
                handleSaveUnified={handleSaveUnified}
                handleSelectChapter={handleSelectChapter}
                loadingEntries={loadingEntries}
                meetingNumber={meetingNumber}
                nextTopic={nextTopic}
                noteMap={noteMap}
                periodRange={periodRange}
                savedNotice={savedNotice}
                saving={saving}
                selectedBook={selectedBook}
                selectedChapter={selectedChapter}
                selectedChapterId={selectedChapterId}
                selectedSubIdx={selectedSubIdx}
                sessionNotes={sessionNotes}
                setDate={setDate}
                setMeetingNumber={setMeetingNumber}
                setNoteMap={setNoteMap}
                setPeriodRange={setPeriodRange}
                setSessionNotes={setSessionNotes}
                setStatusMap={setStatusMap}
                statusMap={statusMap}
                subjectTheme={subjectTheme}
                topic={topic}
              />
            </div>
          )}
        </>
      )}

      {/* SUBVIEW 2: RIWAYAT JURNAL MENGAJAR */}
      {subView === 'riwayat' && (
        <JournalHistoryView
          classes={classes}
          filterJournalClassId={filterJournalClassId}
          filterJournalElement={filterJournalElement}
          filterJournalSubject={filterJournalSubject}
          filteredJournals={filteredJournals}
          handleDeleteJournalRow={handleDeleteJournalRow}
          handleExportJournalCsv={handleExportJournalCsv}
          jDeletingId={jDeletingId}
          openEditJournalModal={openEditJournalModal}
          openNewJournalModal={openNewJournalModal}
          setFilterJournalClassId={setFilterJournalClassId}
          setFilterJournalElement={setFilterJournalElement}
          setFilterJournalSubject={setFilterJournalSubject}
          subjects={subjects}
        />
      )}

      {/* SUBVIEW 3: REKAP KEHADIRAN SISWA */}
      {subView === 'rekap' && activeClass && (
        <AttendanceRekapView
          activeClass={activeClass}
          activeSubject={activeSubject}
          classSessions={rekapFilteredSessions}
          handleExportRekapCsv={handleExportRekapCsv}
          loadingRekap={loadingRekap}
          onSelectRekapMonth={setRekapMonth}
          rekapMonth={effectiveRekapMonth}
          rekapMonths={rekapMonths}
          rekapRows={rekapRows}
          subjectTheme={subjectTheme}
        />
      )}

      {/* Modal: Standalone Create / Edit Journal (with Bab -> Sub-Materi Cascading) */}
      {showJournalModal && (
        <JournalFormModal
          classes={classes}
          editingJournal={editingJournal}
          handleSaveJournalModal={handleSaveJournalModal}
          jActivities={jActivities}
          jAttendanceSummary={jAttendanceSummary}
          jAvailableChapters={jAvailableChapters}
          jChapterId={jChapterId}
          jChapterSubPlan={jChapterSubPlan}
          jClassId={jClassId}
          jClassObj={jClassObj}
          jDate={jDate}
          jElementPai={jElementPai}
          jFollowUp={jFollowUp}
          jObjective={jObjective}
          jPeriodRange={jPeriodRange}
          jReflection={jReflection}
          jSaving={jSaving}
          jSelectedChapter={jSelectedChapter}
          jSubIdx={jSubIdx}
          jSubject={jSubject}
          jTopic={jTopic}
          setJActivities={setJActivities}
          setJAttendanceSummary={setJAttendanceSummary}
          setJChapterId={setJChapterId}
          setJClassId={setJClassId}
          setJDate={setJDate}
          setJElementPai={setJElementPai}
          setJFollowUp={setJFollowUp}
          setJObjective={setJObjective}
          setJPeriodRange={setJPeriodRange}
          setJReflection={setJReflection}
          setJSubIdx={setJSubIdx}
          setJSubject={setJSubject}
          setJTopic={setJTopic}
          setShowJournalModal={setShowJournalModal}
          subjects={subjects}
          textbookById={textbookById}
        />
      )}
    </div>
    {activeClass && (
      <div className="hidden print:block">
        <PrintableAttendanceSheet
          activeClass={activeClass}
          activeSubject={activeSubject}
          date={date}
          meetingNumber={meetingNumber}
          periodRange={periodRange}
          topic={topic}
          students={classStudents}
          statusMap={statusMap}
          noteMap={noteMap}
        />
      </div>
    )}
    </>
  );
}
