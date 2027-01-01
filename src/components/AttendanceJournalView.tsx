import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ClipboardCheck,
  Download,
  FileText,
  Pencil,
  Plus,
  Printer,
  Save,
  Sparkles,
  Trash2,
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
import { formatIndonesianDate, getTodayIsoDate } from '../lib/validation';
import {
  ATTENDANCE_LABELS,
  PAI_CURRICULUM_TEMPLATES,
  PAI_ELEMENTS,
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

  const handleMarkAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    classStudents.forEach((s) => {
      next[s.id] = 'H';
    });
    setStatusMap(next);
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

  const rekapRows = useMemo(() => {
    const validSessionIds = new Set(classSessions.map((s) => s.id));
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
  }, [classStudents, rekapEntries, classSessions]);

  const handleExportRekapCsv = () => {
    if (!activeClass) return;
    const safeSubject = activeSubject.replace(/[^a-zA-Z0-9]+/g, '_');
    downloadCsv(
      `Rekap_Absensi_${safeSubject}_${activeClass.name}.csv`,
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
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Absensi &amp; Jurnal Mengajar Terpadu
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Pilih bab dan sub-materi khusus bab tersebut, tandai kehadiran siswa, lalu simpan absensi sekaligus jurnal dalam satu langkah.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {subView !== 'riwayat' && classes.length > 0 && (
            <select
              value={activeClass?.id || ''}
              onChange={(e) => {
                onSelectClass(e.target.value);
                setActiveSessionId('new');
                setSelectedChapterId('');
                setSelectedSubIdx(null);
                setSavedNotice(null);
              }}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 font-medium"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Kelas {c.name}
                </option>
              ))}
            </select>
          )}

          <div className="inline-flex p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setSubView('catat')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                subView === 'catat'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Catat Pertemuan
            </button>
            <button
              type="button"
              onClick={() => setSubView('riwayat')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                subView === 'riwayat'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Riwayat Jurnal ({journals.length})
            </button>
            <button
              type="button"
              onClick={() => setSubView('rekap')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                subView === 'rekap'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Rekap Siswa
            </button>
          </div>
        </div>
      </div>

      {/* Subject Switcher (for Catat & Rekap) */}
      {subView !== 'riwayat' && (
        <div className="no-print flex flex-wrap items-center gap-2">
          {subjects.map((subj) => {
            const theme = getSubjectTheme(subj, subjects);
            const active = subj === activeSubject;
            return (
              <button
                key={subj}
                type="button"
                onClick={() => {
                  onSelectSubject(subj);
                  setActiveSessionId('new');
                  setSelectedChapterId('');
                  setSelectedSubIdx(null);
                  setSavedNotice(null);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  active ? theme.activeSegment : theme.inactiveSegment
                }`}
              >
                <span
                  className={`w-2.5 h-2.5 rounded-xs shrink-0 ${active ? 'bg-white' : theme.swatchBg}`}
                  aria-hidden="true"
                />
                <span>{subj}</span>
              </button>
            );
          })}
        </div>
      )}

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
              <aside className={`lg:col-span-4 bg-white border rounded-xl overflow-hidden ${subjectTheme.borderTint}`}>
                <div
                  className={`p-4 border-b flex items-center justify-between gap-2 ${subjectTheme.surfaceTint} ${subjectTheme.headerBorderTint}`}
                >
                  <h3 className={`text-xs font-semibold ${subjectTheme.textAccent}`}>
                    Riwayat Pertemuan ({classSessions.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSessionId('new');
                      resetFormFieldsForNew();
                      setSavedNotice(null);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${subjectTheme.solidButton}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Pertemuan Baru</span>
                  </button>
                </div>

                <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
                  {classSessions.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      Belum ada pertemuan tercatat untuk {activeSubject} Kelas {activeClass.name}.
                    </div>
                  ) : (
                    classSessions.map((ses) => {
                      const active = ses.id === activeSessionId;
                      const isConfirming = confirmDeleteSessionId === ses.id;
                      const isDeleting = deletingSessionId === ses.id;
                      const hasSyncedJournal = journals.some((j) => j.id === `jrn_${ses.id}`);
                      return (
                        <div
                          key={ses.id}
                          className={`p-4 transition-colors space-y-2 ${
                            active ? subjectTheme.activeListRow : 'hover:bg-slate-50'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setActiveSessionId(ses.id);
                              setSavedNotice(null);
                            }}
                            className="w-full text-left space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-sm font-semibold ${
                                  active ? subjectTheme.textAccent : 'text-slate-900'
                                }`}
                              >
                                Pertemuan ke-{ses.meetingNumber} {active && '(Diedit)'}
                              </span>
                              <span className="font-mono text-xs text-slate-500 tabular-nums">
                                {formatIndonesianDate(ses.date)}
                              </span>
                            </div>
                            {ses.topic && (
                              <p className="text-xs text-slate-700 font-medium line-clamp-2">
                                {ses.topic}
                              </p>
                            )}
                            {ses.nextTopic && (
                              <p className="text-[11px] text-slate-500 truncate">
                                Lanjutan: {ses.nextTopic}
                              </p>
                            )}
                            <p className="text-xs text-slate-600 tabular-nums">
                              H {ses.presentCount} · S {ses.sickCount} · I {ses.permitCount} · A{' '}
                              {ses.absentCount}
                              {hasSyncedJournal ? ' · Jurnal Tersimpan' : ''}
                            </p>
                          </button>

                          <div className="flex items-center justify-between pt-1 text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveSessionId(ses.id);
                                setSavedNotice(null);
                              }}
                              className={`font-medium hover:underline ${subjectTheme.subTextAccent}`}
                            >
                              {active ? 'Sedang Dipilih' : 'Buka / Ubah'}
                            </button>

                            {isConfirming ? (
                              <div className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded px-2 py-0.5">
                                <button
                                  type="button"
                                  disabled={isDeleting}
                                  onClick={() => void handleDeleteSession(ses.id)}
                                  className="px-1.5 py-0.5 text-[11px] font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded disabled:opacity-50"
                                >
                                  {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteSessionId(null)}
                                  className="px-1 py-0.5 text-[11px] text-slate-600 hover:text-slate-900"
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteSessionId(ses.id)}
                                className="text-slate-400 hover:text-rose-600 font-medium"
                              >
                                Hapus
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </aside>

              {/* Unified Attendance + Journal Workspace */}
              <section className={`lg:col-span-8 bg-white border rounded-xl overflow-hidden ${subjectTheme.borderTint}`}>
                <div
                  className={`p-5 border-b space-y-4 ${subjectTheme.surfaceTint} ${subjectTheme.headerBorderTint}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className={`text-base font-semibold ${subjectTheme.textAccent}`}>
                        {activeSessionId === 'new'
                          ? `Catat Pertemuan Baru · Kelas ${activeClass.name}`
                          : `Ubah Pertemuan ke-${meetingNumber} · Kelas ${activeClass.name}`}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                        {activeSubject} · Hadir: {counts.H} · Sakit: {counts.S} · Izin: {counts.I}{' '}
                        · Alpa: {counts.A}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleMarkAllPresent}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Tandai Hadir Semua</span>
                    </button>
                  </div>

                  {/* Row 1: Tanggal, Pertemuan, Jam Pelajaran */}
                  <div className="grid sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal</label>
                      <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs sm:text-sm font-mono border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Pertemuan Ke-
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={200}
                        value={meetingNumber}
                        onChange={(e) => setMeetingNumber(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs sm:text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Jam Pelajaran
                      </label>
                      <input
                        type="text"
                        maxLength={30}
                        value={periodRange}
                        onChange={(e) => setPeriodRange(e.target.value)}
                        placeholder="Jam ke 1-3"
                        className="w-full px-3 py-1.5 text-xs sm:text-sm border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>

                  {/* STRICT BAB -> SUB-MATERI CASCADING PICKER */}
                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-emerald-700 shrink-0" />
                        <span className="text-xs font-bold text-slate-900">
                          Pilih Bab &amp; Sub-Materi Buku Ajar (Kelas {activeClass.gradeLevel})
                        </span>
                      </div>
                      {selectedBook && (
                        <span className="text-[11px] font-medium text-slate-600">
                          Buku: {selectedBook.title}
                          {selectedChapter?.pageRange ? ` · ${selectedChapter.pageRange}` : ''}
                        </span>
                      )}
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          1. Pilih Bab ({activeSubject})
                        </label>
                        <select
                          value={selectedChapterId}
                          onChange={(e) => handleSelectChapter(e.target.value)}
                          className="w-full px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-800"
                        >
                          <option value="">-- Pilih Bab Resmi --</option>
                          {availableChapters.map((ch) => (
                            <option key={ch.id} value={ch.id}>
                              {ch.kdCode ? `${ch.kdCode}: ` : ''}
                              {ch.topicTitle} (Sem {ch.semester} · {ch.allocationJp} JP)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          2. Pilih Sub-Materi {selectedChapter ? `(${selectedChapter.kdCode || 'Bab Terpilih'})` : ''}
                        </label>
                        {selectedChapter ? (
                          <select
                            value={selectedSubIdx === null ? '' : String(selectedSubIdx)}
                            onChange={(e) => {
                              const idx = Number(e.target.value);
                              if (!Number.isNaN(idx) && chapterSubPlan[idx]) {
                                applySubMaterial(selectedChapter, idx, chapterSubPlan[idx]);
                              }
                            }}
                            className="w-full px-3 py-2 text-xs font-medium border border-emerald-400 rounded-lg bg-emerald-50/40 text-slate-900"
                          >
                            {chapterSubPlan.map((p, idx) => (
                              <option key={p.index} value={idx}>
                                Pertemuan {p.index}: {p.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <div className="px-3 py-2 text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg bg-slate-50">
                            Pilih Bab terlebih dahulu untuk menampilkan sub-materi bab tersebut.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Exclusive sub-materials button strip for the chosen Bab */}
                    {selectedChapter && chapterSubPlan.length > 0 && (
                      <div className="pt-2 border-t border-slate-100 space-y-2">
                        <p className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                          <span>
                            Sub-Materi Khusus {selectedChapter.kdCode || selectedChapter.topicTitle} (klik untuk menerapkan ke Absensi &amp; Jurnal):
                          </span>
                        </p>
                        <div className="grid sm:grid-cols-2 gap-2">
                          {chapterSubPlan.map((plan, idx) => {
                            const active = selectedSubIdx === idx;
                            return (
                              <button
                                key={plan.index}
                                type="button"
                                onClick={() => applySubMaterial(selectedChapter, idx, plan)}
                                className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                                  active
                                    ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold'
                                    : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                <span className="font-mono text-[11px] text-emerald-800 font-bold">
                                  {plan.index}.{' '}
                                </span>
                                <span>{plan.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {topic && (
                      <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span>
                          <strong className="text-slate-800">Materi terpilih:</strong> {topic}
                        </span>
                        {nextTopic && (
                          <span className="text-slate-500">· Lanjutan: {nextTopic}</span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Single optional daily note */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Catatan Pembelajaran Hari Itu (Opsional)
                    </label>
                    <input
                      type="text"
                      maxLength={300}
                      value={sessionNotes}
                      onChange={(e) => setSessionNotes(e.target.value)}
                      placeholder="Mis. Pembelajaran di musala; 2 siswa masih perlu pendampingan tajwid."
                      className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg bg-white"
                    />
                  </div>

                  {savedNotice && (
                    <div
                      className={`p-3 rounded-lg border text-xs font-medium ${
                        savedNotice.type === 'success'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-rose-50 border-rose-200 text-rose-900'
                      }`}
                    >
                      {savedNotice.text}
                    </div>
                  )}
                </div>

                {/* Attendance Roll Call Table */}
                {loadingEntries ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    Memuat daftar kehadiran...
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                          <th className="py-2.5 px-4 w-12 text-right">No</th>
                          <th className="py-2.5 px-4">Nama Siswa</th>
                          <th className="py-2.5 px-4">Status Kehadiran</th>
                          <th className="py-2.5 px-4 w-44">Keterangan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {classStudents.map((stu, idx) => {
                          const currentStatus = statusMap[stu.id] || 'H';
                          return (
                            <tr key={stu.id} className="hover:bg-slate-50/60">
                              <td className="py-2 px-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                                {idx + 1}
                              </td>
                              <td className="py-2 px-4 font-medium text-slate-900">{stu.name}</td>
                              <td className="py-2 px-4">
                                <div className="inline-flex items-center gap-1">
                                  {(['H', 'S', 'I', 'A'] as AttendanceStatus[]).map((st) => {
                                    const selected = currentStatus === st;
                                    const activeStyles: Record<AttendanceStatus, string> = {
                                      H: 'bg-emerald-700 text-white border-emerald-700',
                                      S: 'bg-amber-600 text-white border-amber-600',
                                      I: 'bg-sky-700 text-white border-sky-700',
                                      A: 'bg-rose-700 text-white border-rose-700',
                                    };
                                    return (
                                      <button
                                        key={st}
                                        type="button"
                                        onClick={() =>
                                          setStatusMap((prev) => ({ ...prev, [stu.id]: st }))
                                        }
                                        className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                                          selected
                                            ? activeStyles[st]
                                            : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                                        }`}
                                      >
                                        {ATTENDANCE_LABELS[st]}
                                      </button>
                                    );
                                  })}
                                </div>
                              </td>
                              <td className="py-2 px-4">
                                <input
                                  type="text"
                                  maxLength={200}
                                  value={noteMap[stu.id] || ''}
                                  onChange={(e) =>
                                    setNoteMap((prev) => ({ ...prev, [stu.id]: e.target.value }))
                                  }
                                  placeholder="Catatan..."
                                  className="w-full px-2.5 py-1 text-xs border border-slate-200 rounded-md"
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Unified Action Footer */}
                <div className="p-4 border-t border-slate-200 bg-white flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveUnified(false)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan Absensi Saja</span>
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveUnified(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors disabled:opacity-50"
                  >
                    <FileText className="w-4 h-4" />
                    <span>
                      {saving ? 'Menyimpan...' : 'Simpan Absensi & Jurnal Sekaligus'}
                    </span>
                  </button>
                </div>
              </section>
            </div>
          )}
        </>
      )}

      {/* SUBVIEW 2: RIWAYAT JURNAL MENGAJAR */}
      {subView === 'riwayat' && (
        <div className="space-y-4">
          <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filterJournalSubject}
                onChange={(e) => {
                  setFilterJournalSubject(e.target.value);
                  if (!subjectUsesPaiElements(e.target.value)) setFilterJournalElement('all');
                }}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
              >
                <option value="all">Semua Mapel</option>
                {subjects.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>

              <select
                value={filterJournalClassId}
                onChange={(e) => setFilterJournalClassId(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
              >
                <option value="all">Semua Kelas</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>Kelas {c.name}</option>
                ))}
              </select>

              {(filterJournalSubject === 'all' || subjectUsesPaiElements(filterJournalSubject)) && (
                <select
                  value={filterJournalElement}
                  onChange={(e) => setFilterJournalElement(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
                >
                  <option value="all">Semua Elemen PAI</option>
                  {PAI_ELEMENTS.map((el) => (
                    <option key={el} value={el}>{el}</option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportJournalCsv}
                disabled={filteredJournals.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                disabled={filteredJournals.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-50"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak</span>
              </button>
              <button
                type="button"
                disabled={classes.length === 0}
                onClick={openNewJournalModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tulis Jurnal Manual</span>
              </button>
            </div>
          </div>

          {filteredJournals.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
              <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">Belum Ada Riwayat Jurnal Mengajar</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Simpan pertemuan di tab Catat Pertemuan untuk otomatis mencatat Absensi &amp; Jurnal sekaligus, atau klik Tulis Jurnal Manual.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredJournals.map((item) => {
                const itemSubject = item.subject || subjects[0];
                const cardTheme = getSubjectTheme(itemSubject, subjects);
                return (
                  <article
                    key={item.id}
                    className={`bg-white border rounded-xl overflow-hidden ${cardTheme.borderTint}`}
                  >
                    <div
                      className={`px-6 py-4 border-b flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${cardTheme.surfaceTint} ${cardTheme.headerBorderTint}`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                          <span className="font-mono tabular-nums">
                            {formatIndonesianDate(item.date)}
                          </span>
                          <span>·</span>
                          <span className="font-semibold text-slate-900">Kelas {item.className}</span>
                          <span>·</span>
                          <span className={`font-semibold ${cardTheme.subTextAccent}`}>
                            {itemSubject}
                          </span>
                          <span>·</span>
                          <span>{item.periodRange}</span>
                          {subjectUsesPaiElements(itemSubject) && item.elementPai !== 'Umum' && (
                            <>
                              <span>·</span>
                              <span className="font-medium text-slate-700">{item.elementPai}</span>
                            </>
                          )}
                          {item.attendanceSummary && (
                            <>
                              <span>·</span>
                              <span className="font-mono tabular-nums">{item.attendanceSummary}</span>
                            </>
                          )}
                        </div>
                        <h3 className={`text-base font-semibold ${cardTheme.textAccent}`}>
                          {item.topic}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1 shrink-0 no-print">
                        <button
                          type="button"
                          onClick={() => openEditJournalModal(item)}
                          aria-label="Ubah jurnal"
                          className="p-2 text-slate-400 hover:text-slate-700 rounded-lg"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={jDeletingId === item.id}
                          onClick={() => void handleDeleteJournalRow(item.id)}
                          aria-label="Hapus jurnal"
                          className="p-2 text-slate-400 hover:text-rose-600 disabled:opacity-40 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="p-6 space-y-4 text-sm">
                      <div className="grid md:grid-cols-2 gap-5">
                        <div>
                          <h4 className="text-xs font-semibold text-slate-500 mb-1">
                            Tujuan Pembelajaran
                          </h4>
                          <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                            {item.learningObjective}
                          </p>
                        </div>
                        <div>
                          <h4 className="text-xs font-semibold text-slate-500 mb-1">
                            Kegiatan Pembelajaran
                          </h4>
                          <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                            {item.activities}
                          </p>
                        </div>
                      </div>

                      {(item.reflection || item.followUp) && (
                        <div className="grid md:grid-cols-2 gap-5 pt-3 border-t border-slate-100">
                          {item.reflection && (
                            <div>
                              <h4 className="text-xs font-semibold text-slate-500 mb-1">
                                Refleksi Guru
                              </h4>
                              <p className="text-slate-600 leading-relaxed">{item.reflection}</p>
                            </div>
                          )}
                          {item.followUp && (
                            <div>
                              <h4 className="text-xs font-semibold text-slate-500 mb-1">
                                Rencana Tindak Lanjut
                              </h4>
                              <p className="text-slate-600 leading-relaxed">{item.followUp}</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUBVIEW 3: REKAP KEHADIRAN SISWA */}
      {subView === 'rekap' && activeClass && (
        <div className={`bg-white border rounded-xl overflow-hidden ${subjectTheme.borderTint}`}>
          <div
            className={`p-5 border-b flex flex-wrap items-center justify-between gap-4 ${subjectTheme.surfaceTint} ${subjectTheme.headerBorderTint}`}
          >
            <div>
              <h3 className={`text-base font-semibold ${subjectTheme.textAccent}`}>
                Rekap Kehadiran Kelas {activeClass.name} · {activeSubject}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                Berdasarkan {classSessions.length} pertemuan tercatat
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportRekapCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh CSV Rekap</span>
            </button>
          </div>

          {loadingRekap ? (
            <div className="p-8 text-center text-sm text-slate-500">Memuat rekap absensi...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-4 w-12 text-right">No</th>
                    <th className="py-3 px-4">Nama Siswa</th>
                    <th className="py-3 px-4 text-right tabular-nums">Hadir</th>
                    <th className="py-3 px-4 text-right tabular-nums">Sakit</th>
                    <th className="py-3 px-4 text-right tabular-nums">Izin</th>
                    <th className="py-3 px-4 text-right tabular-nums">Alpa</th>
                    <th className="py-3 px-4 text-right tabular-nums">Kehadiran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {rekapRows.map((row) => (
                    <tr key={row.student.id} className="hover:bg-slate-50/80">
                      <td className="py-2.5 px-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                        {row.idx}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">{row.student.name}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700">
                        {row.h}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-amber-700">
                        {row.s}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-sky-700">
                        {row.i}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-rose-700">
                        {row.a}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                        {row.total > 0 ? `${row.pct}%` : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal: Standalone Create / Edit Journal (with Bab -> Sub-Materi Cascading) */}
      {showJournalModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 no-print">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingJournal ? 'Ubah Catatan Jurnal' : 'Tulis Jurnal Mengajar'}
              </h3>
              <button
                type="button"
                onClick={() => setShowJournalModal(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-900"
              >
                Tutup
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSaveJournalModal(e)}
              className="flex-1 overflow-y-auto p-5 space-y-4"
            >
              <div className="grid sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Mata Pelajaran
                  </label>
                  <select
                    value={jSubject}
                    onChange={(e) => {
                      const nextSubj = e.target.value;
                      setJSubject(nextSubj);
                      setJChapterId('');
                      setJSubIdx(null);
                      setJElementPai(
                        subjectUsesPaiElements(nextSubj) ? "Al-Qur'an dan Hadis" : 'Umum'
                      );
                    }}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {subjects.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kelas</label>
                  <select
                    value={jClassId}
                    onChange={(e) => {
                      setJClassId(e.target.value);
                      setJChapterId('');
                      setJSubIdx(null);
                    }}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>Kelas {c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal</label>
                  <input
                    type="date"
                    required
                    value={jDate}
                    onChange={(e) => setJDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              {/* Bab -> Sub-Materi Picker inside Journal Modal */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-3">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      1. Pilih Bab ({jSubject} · Kelas {jClassObj?.gradeLevel || ''})
                    </label>
                    <select
                      value={jChapterId}
                      onChange={(e) => {
                        const chId = e.target.value;
                        setJChapterId(chId);
                        setJSubIdx(null);
                        const ch = jAvailableChapters.find((c) => c.id === chId);
                        if (ch) {
                          if (subjectUsesPaiElements(jSubject)) {
                            setJElementPai(ch.elementPai === 'Umum' ? "Al-Qur'an dan Hadis" : ch.elementPai);
                          }
                          const plans = buildChapterSubMaterialPlan(
                            ch,
                            ch.bookId ? textbookById.get(ch.bookId) || null : null
                          );
                          if (plans[0]) {
                            setJSubIdx(0);
                            setJTopic(plans[0].fullTopic);
                            setJObjective(ch.competencyBasic.slice(0, 500));
                            setJActivities(plans[0].activityHint);
                            setJFollowUp(
                              `Materi berikutnya: ${resolveNextSubMaterialTopic(jAvailableChapters, ch, 0)}`
                            );
                          }
                        }
                      }}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">-- Pilih Bab --</option>
                      {jAvailableChapters.map((ch) => (
                        <option key={ch.id} value={ch.id}>
                          {ch.kdCode ? `${ch.kdCode}: ` : ''}
                          {ch.topicTitle}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      2. Pilih Sub-Materi Bab Terpilih
                    </label>
                    {jSelectedChapter ? (
                      <select
                        value={jSubIdx === null ? '' : String(jSubIdx)}
                        onChange={(e) => {
                          const idx = Number(e.target.value);
                          const p = jChapterSubPlan[idx];
                          if (p && jSelectedChapter) {
                            setJSubIdx(idx);
                            setJTopic(p.fullTopic);
                            setJActivities(p.activityHint);
                            setJFollowUp(
                              `Materi berikutnya: ${resolveNextSubMaterialTopic(
                                jAvailableChapters,
                                jSelectedChapter,
                                idx
                              )}`
                            );
                          }
                        }}
                        className="w-full px-3 py-1.5 text-xs border border-emerald-400 rounded-lg bg-emerald-50/40"
                      >
                        {jChapterSubPlan.map((p, idx) => (
                          <option key={p.index} value={idx}>
                            Pertemuan {p.index}: {p.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          const tpl = PAI_CURRICULUM_TEMPLATES[Number(e.target.value)];
                          if (tpl) {
                            setJElementPai(tpl.elementPai);
                            setJTopic(tpl.topic);
                            setJObjective(tpl.learningObjective);
                            setJActivities(tpl.activities);
                          }
                        }}
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="" disabled>Atau pilih templat cepat...</option>
                        {PAI_CURRICULUM_TEMPLATES.map((tpl, idx) => (
                          <option key={tpl.topic} value={idx}>
                            Kls {tpl.gradeLevel}: {tpl.topic.slice(0, 36)}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Jam Pelajaran</label>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={jPeriodRange}
                    onChange={(e) => setJPeriodRange(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                {subjectUsesPaiElements(jSubject) && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Elemen PAI</label>
                    <select
                      value={jElementPai === 'Umum' ? "Al-Qur'an dan Hadis" : jElementPai}
                      onChange={(e) => setJElementPai(e.target.value as ElementPai)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      {PAI_ELEMENTS.map((el) => (
                        <option key={el} value={el}>{el}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Ringkasan Hadir
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={jAttendanceSummary}
                    onChange={(e) => setJAttendanceSummary(e.target.value)}
                    placeholder="H: 30 · S: 1 · I: 0 · A: 0"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Topik / Materi Pokok *
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={jTopic}
                  onChange={(e) => setJTopic(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tujuan Pembelajaran *
                  </label>
                  <textarea
                    rows={3}
                    required
                    maxLength={500}
                    value={jObjective}
                    onChange={(e) => setJObjective(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kegiatan Pembelajaran *
                  </label>
                  <textarea
                    rows={3}
                    required
                    maxLength={1000}
                    value={jActivities}
                    onChange={(e) => setJActivities(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Refleksi</label>
                  <textarea
                    rows={2}
                    maxLength={600}
                    value={jReflection}
                    onChange={(e) => setJReflection(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tindak Lanjut</label>
                  <textarea
                    rows={2}
                    maxLength={400}
                    value={jFollowUp}
                    onChange={(e) => setJFollowUp(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowJournalModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={jSaving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg disabled:opacity-50"
                >
                  {jSaving ? 'Menyimpan...' : 'Simpan Jurnal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
