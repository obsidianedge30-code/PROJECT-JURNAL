import { getSubjectTheme } from '../../lib/subjectTheme';
import type { Assessment, ClassRoom, ExamAnswerKey, ExamGradingRecord, Student, TeacherProfile } from '../../types/pai';
import { useAnswerKeyManager } from './useAnswerKeyManager';
import { useExamGraderDerived } from './useExamGraderDerived';
import { useExamGraderLocalState } from './useExamGraderLocalState';
import { useExamHistoryActions } from './useExamHistoryActions';
import { useExamRecordEditor } from './useExamRecordEditor';
import { useExamScan } from './useExamScan';
import { useExamSheet } from './useExamSheet';

interface UseExamGraderWorkspaceParams {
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
}

export function useExamGraderWorkspace({
  uid, profile, subjects, classes, students, assessments,
  examGradings, examAnswerKeys, selectedClassId, selectedSubject,
  onSelectClass, onSelectSubject, onRefreshAll,
}: UseExamGraderWorkspaceParams) {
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

  return {
    activeSubject,
    subjectTheme,
    local,
    answerKeyMgr,
    sheet,
    derived,
    scan,
    recordMerged,
    classId,
    errorMsg,
    noticeMsg,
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
  };
}
