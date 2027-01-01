import type { SubjectTheme } from '../../lib/subjectTheme';
import type { ClassRoom, ExamAnswerKey } from '../../types/pai';
import { ExamGraderLeftPanel } from './ExamGraderLeftPanel';
import { ExamGraderRightPanel } from './ExamGraderRightPanel';
import type { useAnswerKeyManager } from './useAnswerKeyManager';
import type { useExamGraderDerived } from './useExamGraderDerived';
import type { useExamGraderLocalState } from './useExamGraderLocalState';
import type { useExamHistoryActions } from './useExamHistoryActions';
import type { useExamRecordEditor } from './useExamRecordEditor';
import type { useExamScan } from './useExamScan';
import type { useExamSheet } from './useExamSheet';

interface ExamGraderPanelsProps {
  answerKeyMgr: ReturnType<typeof useAnswerKeyManager>;
  sheet: ReturnType<typeof useExamSheet>;
  scan: ReturnType<typeof useExamScan>;
  derived: ReturnType<typeof useExamGraderDerived>;
  local: ReturnType<typeof useExamGraderLocalState>;
  editor: ReturnType<typeof useExamRecordEditor> & ReturnType<typeof useExamHistoryActions>;
  activeSubject: string;
  classes: ClassRoom[];
  examAnswerKeys: ExamAnswerKey[];
  onSelectClass: (classId: string) => void;
  subjectTheme: SubjectTheme;
}

export function ExamGraderPanels({
  answerKeyMgr, sheet, scan, derived, local, editor,
  activeSubject, classes, examAnswerKeys, onSelectClass, subjectTheme,
}: ExamGraderPanelsProps) {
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
    setShowKeyEditor,
    showKeyEditor,
    subjectKeys,
    uploadingKey,
  } = answerKeyMgr;
  const {
    handleSelectPhoto,
    loadingSheetFile,
    photoPreviewUrl,
    sheetFileKind,
    sheetFileName,
    sheetFileSize,
    sheetPageCount,
  } = sheet;
  const {
    handleScanExamPhoto,
    hasLoadedSheet,
    scanning,
  } = scan;
  const {
    classStudents,
    parsedKkm,
    parsedPoints,
    liveStats,
  } = derived;
  const {
    fileInputRef,
    keyFileInputRef,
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
    studentId,
    setStudentId,
    studentName,
    setStudentName,
    questions,
    manualTotalQuestions,
    setManualTotalQuestions,
    manualCorrectCount,
    setManualCorrectCount,
    manualBlankCount,
    setManualBlankCount,
    summaryNote,
    setSummaryNote,
  } = local;
  const {
    handleAddBlankQuestionRow,
    handleQuestionStatusChange,
    handleQuestionStudentAnswerChange,
    handleSaveRecord,
    saving,
  } = editor;

  return (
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
  );
}
