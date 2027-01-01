import { useMemo, useRef, useState } from 'react';
import { getSubjectTheme } from '../lib/subjectTheme';
import { computeExamScore } from './exam-grader/examFilePrep';
import { ExamGraderHistory } from './exam-grader/ExamGraderHistory';
import { ExamGraderHeader } from './exam-grader/ExamGraderHeader';
import { useAnswerKeyManager } from './exam-grader/useAnswerKeyManager';
import { useExamHistoryActions } from './exam-grader/useExamHistoryActions';
import { useExamRecordEditor } from './exam-grader/useExamRecordEditor';
import { useExamScan } from './exam-grader/useExamScan';
import { useExamSheet } from './exam-grader/useExamSheet';
import { ExamGraderLeftPanel } from './exam-grader/ExamGraderLeftPanel';
import { ExamGraderRightPanel } from './exam-grader/ExamGraderRightPanel';
import { getTodayIsoDate } from '../lib/validation';
import { type Assessment, type ClassRoom, type ExamAnswerKey, type ExamGradingQuestion, type ExamGradingRecord, type ExamScoringMode, type Student, type TeacherProfile } from '../types/pai';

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
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const keyFileInputRef = useRef<HTMLInputElement | null>(null);

  // Pengaturan Pemeriksaan Ulangan
  const [examTitle, setExamTitle] = useState('Ulangan Harian');
  const [date, setDate] = useState(getTodayIsoDate());
  const [classId, setClassId] = useState(selectedClassId || classes[0]?.id || '');
  const [kkmInput, setKkmInput] = useState(String(profile?.kktp ?? 75));
  const [scoringMode, setScoringMode] = useState<ExamScoringMode>('per_question');
  const [pointsInput, setPointsInput] = useState('10');
  const [questionCountHintInput, setQuestionCountHintInput] = useState('');



  // State Hasil & Koreksi
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [studentId, setStudentId] = useState<string>('');
  const [studentName, setStudentName] = useState<string>('');
  const [questions, setQuestions] = useState<ExamGradingQuestion[]>([]);
  const [manualTotalQuestions, setManualTotalQuestions] = useState<number>(10);
  const [manualCorrectCount, setManualCorrectCount] = useState<number>(0);
  const [manualBlankCount, setManualBlankCount] = useState<number>(0);
  const [summaryNote, setSummaryNote] = useState<string>('');
  const [savedAssessmentId, setSavedAssessmentId] = useState<string>('');

  // Status proses
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const {
    activeKeyFileName,
    activeKeyId,
    activeKeyItems,
    answerKey,
    deletingKeyId,
    handleDeleteActiveAnswerKey,
    handleManualKeyTextChange,
    handleSaveManualAnswerKey,
    handleSelectSavedKeyId,
    handleUploadAnswerKey,
    savingKey,
    setActiveKeyItems,
    setAnswerKey,
    setShowKeyEditor,
    showKeyEditor,
    subjectKeys,
    uploadingKey,
  } = useAnswerKeyManager({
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
    handleSelectPhoto,
    loadingSheetFile,
    photoPreviewUrl,
    setPhotoPreviewUrl,
    setSheetBase64,
    setSheetFileName,
    setSheetFileSize,
    setSheetPageCount,
    setSheetPageImages,
    setSheetTextFallback,
    sheetBase64,
    sheetFileKind,
    sheetFileName,
    sheetFileSize,
    sheetMimeType,
    sheetPageCount,
    sheetPageImages,
    sheetTextFallback,
  } = useExamSheet({ setErrorMsg, setNoticeMsg });



  const activeClass = useMemo(
    () => classes.find((c) => c.id === classId) || null,
    [classes, classId]
  );

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.classId === classId)
        .sort((a, b) => a.orderIndex - b.orderIndex || a.name.localeCompare(b.name)),
    [students, classId]
  );

  const parsedKkm = useMemo(() => {
    const num = Number(kkmInput);
    return Number.isFinite(num) ? Math.min(100, Math.max(0, num)) : 75;
  }, [kkmInput]);

  const parsedPoints = useMemo(() => {
    const num = Number(pointsInput);
    return Number.isFinite(num) && num > 0 ? Math.min(100, Math.max(0.1, num)) : 10;
  }, [pointsInput]);

  // Hitung skor langsung dari daftar soal (jika ada) atau input ringkas
  const liveStats = useMemo(() => {
    const hasQuestions = questions.length > 0;
    const total = hasQuestions ? Math.max(1, questions.length) : Math.max(1, manualTotalQuestions);
    const correct = hasQuestions
      ? questions.filter((q) => q.status === 'benar').length
      : Math.min(total, Math.max(0, manualCorrectCount));
    const blank = hasQuestions
      ? questions.filter((q) => q.status === 'kosong').length
      : Math.min(Math.max(0, total - correct), Math.max(0, manualBlankCount));
    const wrong = Math.max(0, total - correct - blank);
    const needReview = hasQuestions ? questions.filter((q) => q.status === 'perlu_cek').length : 0;
    const score = computeExamScore(correct, total, scoringMode, parsedPoints);
    const passedKkm = score >= parsedKkm;
    return { total, correct, wrong, blank, needReview, score, passedKkm };
  }, [
    questions,
    manualTotalQuestions,
    manualCorrectCount,
    manualBlankCount,
    scoringMode,
    parsedPoints,
    parsedKkm,
  ]);





  const { handleScanExamPhoto, hasLoadedSheet, scanning } = useExamScan({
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

  const {
    deletingId,
    filteredHistory,
    handleAddBlankQuestionRow,
    handleDeleteHistory,
    handleExportHistoryCsv,
    handleLoadHistoryRecord,
    handleQuestionStatusChange,
    handleQuestionStudentAnswerChange,
    handleResetForm,
    handleSaveRecord,
    historyClassFilter,
    historySearch,
    saving,
    setHistoryClassFilter,
    setHistorySearch,
  } = { ...recordEditor, ...recordHistory };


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

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <ExamGraderLeftPanel
          activeKeyFileName={activeKeyFileName}
          activeKeyId={activeKeyId}
          activeKeyItems={activeKeyItems}
          activeSubject={activeSubject}
          answerKey={answerKey}
          classId={classId}
          classes={classes}
          date={date}
          deletingKeyId={deletingKeyId}
          examAnswerKeys={examAnswerKeys}
          examTitle={examTitle}
          fileInputRef={fileInputRef}
          handleDeleteActiveAnswerKey={handleDeleteActiveAnswerKey}
          handleManualKeyTextChange={handleManualKeyTextChange}
          handleSaveManualAnswerKey={handleSaveManualAnswerKey}
          handleScanExamPhoto={handleScanExamPhoto}
          handleSelectPhoto={handleSelectPhoto}
          handleSelectSavedKeyId={handleSelectSavedKeyId}
          handleUploadAnswerKey={handleUploadAnswerKey}
          hasLoadedSheet={hasLoadedSheet}
          keyFileInputRef={keyFileInputRef}
          kkmInput={kkmInput}
          loadingSheetFile={loadingSheetFile}
          onSelectClass={onSelectClass}
          photoPreviewUrl={photoPreviewUrl}
          pointsInput={pointsInput}
          questionCountHintInput={questionCountHintInput}
          savingKey={savingKey}
          scanning={scanning}
          scoringMode={scoringMode}
          setClassId={setClassId}
          setDate={setDate}
          setExamTitle={setExamTitle}
          setKkmInput={setKkmInput}
          setPointsInput={setPointsInput}
          setQuestionCountHintInput={setQuestionCountHintInput}
          setScoringMode={setScoringMode}
          setShowKeyEditor={setShowKeyEditor}
          setStudentId={setStudentId}
          sheetFileKind={sheetFileKind}
          sheetFileName={sheetFileName}
          sheetFileSize={sheetFileSize}
          sheetPageCount={sheetPageCount}
          showKeyEditor={showKeyEditor}
          subjectKeys={subjectKeys}
          subjectTheme={subjectTheme}
          uploadingKey={uploadingKey}
        />
        <ExamGraderRightPanel
          classId={classId}
          classStudents={classStudents}
          editingRecordId={editingRecordId}
          handleAddBlankQuestionRow={handleAddBlankQuestionRow}
          handleQuestionStatusChange={handleQuestionStatusChange}
          handleQuestionStudentAnswerChange={handleQuestionStudentAnswerChange}
          handleSaveRecord={handleSaveRecord}
          liveStats={liveStats}
          manualBlankCount={manualBlankCount}
          manualCorrectCount={manualCorrectCount}
          manualTotalQuestions={manualTotalQuestions}
          parsedKkm={parsedKkm}
          parsedPoints={parsedPoints}
          questions={questions}
          saving={saving}
          scoringMode={scoringMode}
          setManualBlankCount={setManualBlankCount}
          setManualCorrectCount={setManualCorrectCount}
          setManualTotalQuestions={setManualTotalQuestions}
          setStudentId={setStudentId}
          setStudentName={setStudentName}
          setSummaryNote={setSummaryNote}
          studentId={studentId}
          studentName={studentName}
          subjectTheme={subjectTheme}
          summaryNote={summaryNote}
        />
      </div>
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
