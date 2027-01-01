import { ClipboardCheck } from 'lucide-react';
import { formatIndonesianDate } from '../../lib/validation';
import type { SubjectTheme } from '../../lib/subjectTheme';
import type { AttendanceSession, ClassRoom, CurriculumItem, Student, TeachingJournal } from '../../types/pai';
import { SessionSidebar } from './SessionSidebar';
import { SessionWorkspace } from './SessionWorkspace';
import type { useSessionActions } from './useSessionActions';
import type { useSessionForm } from './useSessionForm';

interface AttendanceCatatViewProps {
  session: ReturnType<typeof useSessionForm> & ReturnType<typeof useSessionActions>;
  subView: 'catat' | 'riwayat' | 'rekap';
  activeSubject: string;
  activeClass: ClassRoom | null;
  classStudents: Student[];
  classSessions: AttendanceSession[];
  availableChapters: CurriculumItem[];
  subjectTheme: SubjectTheme;
  journals: TeachingJournal[];
}

export function AttendanceCatatView({
  session, subView, activeSubject, activeClass, classStudents, classSessions,
  availableChapters, subjectTheme, journals,
}: AttendanceCatatViewProps) {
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
    selectedSubIdx,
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
  } = session;

  if (subView !== 'catat') return null;

  return (
    <>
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
    </>
  );
}
