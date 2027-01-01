import { getSubjectTheme } from '../lib/subjectTheme';
import { ExamGraderHistory } from './exam-grader/ExamGraderHistory';
import { ExamGraderHeader } from './exam-grader/ExamGraderHeader';
import { useAnswerKeyManager } from './exam-grader/useAnswerKeyManager';
import { useExamHistoryActions } from './exam-grader/useExamHistoryActions';
import { useExamRecordEditor } from './exam-grader/useExamRecordEditor';
import { useExamScan } from './exam-grader/useExamScan';
import { useExamSheet } from './exam-grader/useExamSheet';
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




import { useExamGraderDerived } from './exam-grader/useExamGraderDerived';

import { ExamGraderPanels } from './exam-grader/ExamGraderPanels';
import { useExamGraderLocalState } from './exam-grader/useExamGraderLocalState';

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
  const activeSubject = subjects.includes(selectedSubject) ? selectedSubject : subjects[0];
  const subjectTheme = getSubjectTheme(activeSubject, subjects);
const local = useExamGraderLocalState({ classes, selectedClassId, profile });
const {
  examTitle,
  setExamTitle,
  date,
  setDate,
  classId,
  setClassId,
  kkmInput,
  setKkmInput,
  scoringMode,
  setScoringMode,
  pointsInput,
  setPointsInput,
  questionCountHintInput,
  setQuestionCountHintInput,
  editingRecordId,
  setEditingRecordId,
  studentId,
  setStudentId,
  studentName,
  setStudentName,
  questions,
  setQuestions,
  manualTotalQuestions,
  setManualTotalQuestions,
  manualCorrectCount,
  setManualCorrectCount,
  manualBlankCount,
  setManualBlankCount,
  summaryNote,
  setSummaryNote,
  savedAssessmentId,
  setSavedAssessmentId,
  errorMsg,
  setErrorMsg,
  noticeMsg,
  setNoticeMsg,
} = local;


const answerKeyMgr = useAnswerKeyManager({
    activeSubject,
    examAnswerKeys,
    examTitle,
    onRefreshAll,
    questionCountHintInput,
    setErrorMsg,
    setExamTitle,
    setManualTotalQuestions,
    setNoticeMsg,
    setQuestionCountHintInput,
    uid,
});
const {
  activeKeyItems,
  answerKey,
  setActiveKeyItems,
  setAnswerKey,
} = answerKeyMgr;

const sheet = useExamSheet({ setErrorMsg, setNoticeMsg });



const derived = useExamGraderDerived({
    classes, classId, students, kkmInput, pointsInput,
    questions, manualTotalQuestions, manualCorrectCount, manualBlankCount, scoringMode,
});
const {
  activeClass,
  parsedKkm,
  parsedPoints,
  liveStats,
} = derived;
const {
  setPhotoPreviewUrl,
  setSheetBase64,
  setSheetFileName,
  setSheetFileSize,
  setSheetPageCount,
  setSheetPageImages,
  setSheetTextFallback,
  sheetBase64,
  sheetFileName,
  sheetMimeType,
  sheetPageImages,
  sheetTextFallback,
} = sheet;





const scan = useExamScan({
    activeKeyItems,
    activeSubject,
    answerKey,
    classId,
    classes,
    examTitle,
    onSelectClass,
    parsedKkm,
    parsedPoints,
    questionCountHintInput,
    scoringMode,
    setClassId,
    setEditingRecordId,
    setErrorMsg,
    setManualBlankCount,
    setManualCorrectCount,
    setManualTotalQuestions,
    setNoticeMsg,
    setQuestions,
    setSavedAssessmentId,
    setStudentId,
    setStudentName,
    setSummaryNote,
    sheetBase64,
    sheetFileName,
    sheetMimeType,
    sheetPageImages,
    sheetTextFallback,
    students,
});

  const recordEditor = useExamRecordEditor({
    activeClass,
    activeKeyItems,
    activeSubject,
    answerKey,
    assessments,
    date,
    editingRecordId,
    examGradings,
    examTitle,
    liveStats,
    onRefreshAll,
    onSelectSubject,
    parsedKkm,
    parsedPoints,
    questions,
    savedAssessmentId,
    scoringMode,
    summaryNote,
    setActiveKeyItems,
    setAnswerKey,
    setClassId,
    setDate,
    setEditingRecordId,
    setErrorMsg,
    setExamTitle,
    setKkmInput,
    setManualBlankCount,
    setManualCorrectCount,
    setManualTotalQuestions,
    setNoticeMsg,
    setPhotoPreviewUrl,
    setPointsInput,
    setQuestions,
    setSavedAssessmentId,
    setScoringMode,
    setSheetBase64,
    setSheetFileName,
    setSheetFileSize,
    setSheetPageCount,
    setSheetPageImages,
    setSheetTextFallback,
    setStudentId,
    setStudentName,
    setSummaryNote,
    studentId,
    studentName,
    subjects,
    uid,
  });
  const recordHistory = useExamHistoryActions({
    handleResetForm: recordEditor.handleResetForm,
    activeClass,
    activeKeyItems,
    activeSubject,
    answerKey,
    assessments,
    date,
    editingRecordId,
    examGradings,
    examTitle,
    liveStats,
    onRefreshAll,
    onSelectSubject,
    parsedKkm,
    parsedPoints,
    questions,
    savedAssessmentId,
    scoringMode,
    summaryNote,
    setActiveKeyItems,
    setAnswerKey,
    setClassId,
    setDate,
    setEditingRecordId,
    setErrorMsg,
    setExamTitle,
    setKkmInput,
    setManualBlankCount,
    setManualCorrectCount,
    setManualTotalQuestions,
    setNoticeMsg,
    setPhotoPreviewUrl,
    setPointsInput,
    setQuestions,
    setSavedAssessmentId,
    setScoringMode,
    setSheetBase64,
    setSheetFileName,
    setSheetFileSize,
    setSheetPageCount,
    setSheetPageImages,
    setSheetTextFallback,
    setStudentId,
    setStudentName,
    setSummaryNote,
    studentId,
    studentName,
    subjects,
    uid,
  });

const recordMerged = { ...recordEditor, ...recordHistory };
const {
  deletingId,
  filteredHistory,
  handleDeleteHistory,
  handleExportHistoryCsv,
  handleLoadHistoryRecord,
  handleResetForm,
  historyClassFilter,
  historySearch,
  setHistoryClassFilter,
  setHistorySearch,
} = recordMerged;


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
