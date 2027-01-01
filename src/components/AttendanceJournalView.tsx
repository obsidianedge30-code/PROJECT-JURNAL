import { AttendanceHeader } from './attendance-journal/AttendanceHeader';
import { AttendanceRekapView } from './attendance-journal/AttendanceRekapView';
import { JournalHistoryView } from './attendance-journal/JournalHistoryView';
import { PrintableAttendanceSheet } from './attendance-journal/PrintableAttendanceSheet';
import { useAttendanceRekap } from './attendance-journal/useAttendanceRekap';
import { useJournalManager } from './attendance-journal/useJournalManager';
import { useSessionForm } from './attendance-journal/useSessionForm';
import { useSessionActions } from './attendance-journal/useSessionActions';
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

import { useAttendanceScope } from './attendance-journal/useAttendanceScope';

import { AttendanceCatatView } from './attendance-journal/AttendanceCatatView';
import { AttendanceJournalModal } from './attendance-journal/AttendanceJournalModal';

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
  const {
    activeSubject, subjectTheme, activeClass, classStudents, classSessions,
    textbookById, availableChapters, subView, setSubView,
  } = useAttendanceScope({ subjects, selectedSubject, selectedClassId, classes, students, sessions, textbooks, curriculumItems, initialSubView });




  const sessionForm = useSessionForm({ uid, activeClass, activeSubject, classStudents, classSessions, journals, availableChapters, textbookById, presetCurriculumItem, onClearPreset, setSubView });

const session = {
    ...sessionForm,
    ...useSessionActions({ form: sessionForm, uid, activeClass, activeSubject, classStudents, classSessions, journals, onRefreshAll }),
};
  const {
    setActiveSessionId,
    date,
    meetingNumber,
    periodRange,
    setSelectedChapterId,
    setSelectedSubIdx,
    topic,
    statusMap,
    noteMap,
    setSavedNotice,
  } = session;

  const journal = useJournalManager({ uid, subjects, classes, journals, curriculumItems, textbookById, activeClass, activeSubject, onRefreshAll });
const {
  filterJournalSubject,
  setFilterJournalSubject,
  filterJournalClassId,
  setFilterJournalClassId,
  filterJournalElement,
  setFilterJournalElement,
  jDeletingId,
  filteredJournals,
  openNewJournalModal,
  openEditJournalModal,
  handleDeleteJournalRow,
  handleExportJournalCsv,
} = journal;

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
      <AttendanceCatatView
        session={session}
        subView={subView}
        activeSubject={activeSubject}
        activeClass={activeClass}
        classStudents={classStudents}
        classSessions={classSessions}
        availableChapters={availableChapters}
        subjectTheme={subjectTheme}
        journals={journals}
      />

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
      <AttendanceJournalModal
        journal={journal}
        classes={classes}
        subjects={subjects}
        textbookById={textbookById}
      />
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
