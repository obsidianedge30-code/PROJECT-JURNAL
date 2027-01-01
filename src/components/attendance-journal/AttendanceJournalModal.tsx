import type { ClassRoom, Textbook } from '../../types/pai';
import { JournalFormModal } from './JournalFormModal';
import type { useJournalManager } from './useJournalManager';

interface AttendanceJournalModalProps {
  journal: ReturnType<typeof useJournalManager>;
  classes: ClassRoom[];
  subjects: string[];
  textbookById: Map<string, Textbook>;
}

export function AttendanceJournalModal({ journal, classes, subjects, textbookById }: AttendanceJournalModalProps) {
  const {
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
    jClassObj,
    jAvailableChapters,
    jSelectedChapter,
    jChapterSubPlan,
    handleSaveJournalModal,
  } = journal;

  return (
    <>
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
    </>
  );
}
