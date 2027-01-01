import { ExamGraderHistory } from './exam-grader/ExamGraderHistory';
import { ExamGraderHeader } from './exam-grader/ExamGraderHeader';
import { type Assessment, type ClassRoom, type ExamAnswerKey, type ExamGradingRecord, type Student, type TeacherProfile } from '../types/pai';

interface ExamGraderViewProps {
  uid: string;
  profile: TeacherProfile | null;
  subjects: string[];
  classes: ClassRoom[];
  students: Student[];
  assessments: Assessment[];
  examGradings: ExamGradingRecord[];
  examAnswerKeys: ExamAnswerKey[];
  selectedClassId: string;
  selectedSubject: string;
  onSelectClass: (classId: string) => void;
  onSelectSubject: (subject: string) => void;
  onRefreshAll: () => Promise<void>;
  onNavigateToGradebook: (classId?: string, subject?: string) => void;
}





import { ExamGraderPanels } from './exam-grader/ExamGraderPanels';
import { useExamGraderWorkspace } from './exam-grader/useExamGraderWorkspace';

export function ExamGraderView({
  uid,
  profile,
  subjects,
  classes,
  students,
  assessments,
  examGradings,
  examAnswerKeys,
  selectedClassId,
  selectedSubject,
  onSelectClass,
  onSelectSubject,
  onRefreshAll,
  onNavigateToGradebook,
}: ExamGraderViewProps) {
  const ws = useExamGraderWorkspace({
    uid, profile, subjects, classes, students, assessments,
    examGradings, examAnswerKeys, selectedClassId, selectedSubject,
    onSelectClass, onSelectSubject, onRefreshAll,
  });
  const {
    activeSubject, subjectTheme, local, answerKeyMgr, sheet, derived, scan,
    recordMerged, classId, errorMsg, noticeMsg, deletingId, filteredHistory,
    handleDeleteHistory, handleExportHistoryCsv, handleLoadHistoryRecord,
    handleResetForm, historyClassFilter, historySearch,
    setHistoryClassFilter, setHistorySearch,
  } = ws;


  return (
    <div className="space-y-6">
      <ExamGraderHeader
        activeSubject={activeSubject}
        classId={classId}
        errorMsg={errorMsg}
        handleResetForm={handleResetForm}
        noticeMsg={noticeMsg}
        onNavigateToGradebook={onNavigateToGradebook}
        onSelectSubject={onSelectSubject}
        subjects={subjects}
      />

      <ExamGraderPanels
        answerKeyMgr={answerKeyMgr}
        sheet={sheet}
        scan={scan}
        derived={derived}
        local={local}
        editor={recordMerged}
        activeSubject={activeSubject}
        classes={classes}
        examAnswerKeys={examAnswerKeys}
        onSelectClass={onSelectClass}
        subjectTheme={subjectTheme}
      />
      <ExamGraderHistory
        classes={classes}
        deletingId={deletingId}
        examGradings={examGradings}
        filteredHistory={filteredHistory}
        handleDeleteHistory={handleDeleteHistory}
        handleExportHistoryCsv={handleExportHistoryCsv}
        handleLoadHistoryRecord={handleLoadHistoryRecord}
        historyClassFilter={historyClassFilter}
        historySearch={historySearch}
        setHistoryClassFilter={setHistoryClassFilter}
        setHistorySearch={setHistorySearch}
      />
    </div>
  );
}
