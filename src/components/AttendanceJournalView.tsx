import { useEffect, useMemo, useState } from 'react';
import {
  ClipboardCheck,
} from 'lucide-react';
import { compareCurriculumOrder } from '../lib/curriculumHelpers';
import { getSubjectTheme } from '../lib/subjectTheme';
import { AttendanceHeader } from './attendance-journal/AttendanceHeader';
import { AttendanceRekapView } from './attendance-journal/AttendanceRekapView';
import { JournalFormModal } from './attendance-journal/JournalFormModal';
import { JournalHistoryView } from './attendance-journal/JournalHistoryView';
import { SessionSidebar } from './attendance-journal/SessionSidebar';
import { SessionWorkspace } from './attendance-journal/SessionWorkspace';
import { PrintableAttendanceSheet } from './attendance-journal/PrintableAttendanceSheet';
import { useAttendanceRekap } from './attendance-journal/useAttendanceRekap';
import { useJournalManager } from './attendance-journal/useJournalManager';
import { useSessionForm } from './attendance-journal/useSessionForm';
import { useSessionActions } from './attendance-journal/useSessionActions';
import { formatIndonesianDate } from '../lib/validation';
import { type AttendanceSession, type ClassRoom, type CurriculumItem, type Student, type TeachingJournal, type Textbook } from '../types/pai';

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




  const sessionForm = useSessionForm({ uid, activeClass, activeSubject, classStudents, classSessions, journals, availableChapters, textbookById, presetCurriculumItem, onClearPreset, setSubView });

  const {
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
    topic,
    nextTopic,
    sessionNotes,
    setSessionNotes,
    statusMap,
    setStatusMap,
    noteMap,
    setNoteMap,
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
  } = {
    ...sessionForm,
    ...useSessionActions({ form: sessionForm, uid, activeClass, activeSubject, classStudents, classSessions, journals, onRefreshAll }),
  };

  const {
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
  } = useJournalManager({ uid, subjects, classes, journals, curriculumItems, textbookById, activeClass, activeSubject, onRefreshAll });

  const {
    loadingRekap,
    setRekapMonth,
    rekapMonths,
    effectiveRekapMonth,
    rekapFilteredSessions,
    rekapRows,
    handleExportRekapCsv,
  } = useAttendanceRekap({ uid, subView, activeClass, activeSubject, classStudents, classSessions, sessions });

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
