import type { ChangeEvent, Dispatch, RefObject, SetStateAction } from 'react';
import { Upload } from 'lucide-react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import type {
  ClassRoom,
  ExamAnswerKey,
  ExamAnswerKeyItem,
  ExamScoringMode,
} from '../../types/pai';

interface ExamGraderLeftPanelProps {
  activeKeyFileName: string;
  activeKeyId: string;
  activeKeyItems: ExamAnswerKeyItem[];
  activeSubject: string;
  answerKey: string;
  classId: string;
  classes: ClassRoom[];
  date: string;
  deletingKeyId: string | null;
  examAnswerKeys: ExamAnswerKey[];
  examTitle: string;
  fileInputRef: RefObject<HTMLInputElement | null>;
  handleDeleteActiveAnswerKey: () => void;
  handleManualKeyTextChange: (nextText: string) => void;
  handleSaveManualAnswerKey: () => void;
  handleScanExamPhoto: () => void;
  handleSelectPhoto: (e: ChangeEvent<HTMLInputElement>) => void;
  handleSelectSavedKeyId: (nextId: string) => void;
  handleUploadAnswerKey: (e: ChangeEvent<HTMLInputElement>) => void;
  hasLoadedSheet: boolean;
  keyFileInputRef: RefObject<HTMLInputElement | null>;
  kkmInput: string;
  loadingSheetFile: boolean;
  onSelectClass: (classId: string) => void;
  photoPreviewUrl: string;
  pointsInput: string;
  questionCountHintInput: string;
  savingKey: boolean;
  scanning: boolean;
  scoringMode: ExamScoringMode;
  setClassId: Dispatch<SetStateAction<string>>;
  setDate: Dispatch<SetStateAction<string>>;
  setExamTitle: Dispatch<SetStateAction<string>>;
  setKkmInput: Dispatch<SetStateAction<string>>;
  setPointsInput: Dispatch<SetStateAction<string>>;
  setQuestionCountHintInput: Dispatch<SetStateAction<string>>;
  setScoringMode: Dispatch<SetStateAction<ExamScoringMode>>;
  setShowKeyEditor: Dispatch<SetStateAction<boolean>>;
  setStudentId: Dispatch<SetStateAction<string>>;
  sheetFileKind: 'image' | 'pdf' | 'document';
  sheetFileName: string;
  sheetFileSize: number;
  sheetPageCount: number;
  showKeyEditor: boolean;
  subjectKeys: ExamAnswerKey[];
  subjectTheme: SubjectTheme;
  uploadingKey: boolean;
}

import { AnswerKeyPanel } from './AnswerKeyPanel';
import { ExamSetupPanel } from './ExamSetupPanel';
import { KkmScoringPanel } from './KkmScoringPanel';
import { SheetUploadPanel } from './SheetUploadPanel';

export function ExamGraderLeftPanel({
  activeKeyFileName,
  activeKeyId,
  activeKeyItems,
  activeSubject,
  answerKey,
  classId,
  classes,
  date,
  deletingKeyId,
  examAnswerKeys,
  examTitle,
  fileInputRef,
  handleDeleteActiveAnswerKey,
  handleManualKeyTextChange,
  handleSaveManualAnswerKey,
  handleScanExamPhoto,
  handleSelectPhoto,
  handleSelectSavedKeyId,
  handleUploadAnswerKey,
  hasLoadedSheet,
  keyFileInputRef,
  kkmInput,
  loadingSheetFile,
  onSelectClass,
  photoPreviewUrl,
  pointsInput,
  questionCountHintInput,
  savingKey,
  scanning,
  scoringMode,
  setClassId,
  setDate,
  setExamTitle,
  setKkmInput,
  setPointsInput,
  setQuestionCountHintInput,
  setScoringMode,
  setShowKeyEditor,
  setStudentId,
  sheetFileKind,
  sheetFileName,
  sheetFileSize,
  sheetPageCount,
  showKeyEditor,
  subjectKeys,
  subjectTheme,
  uploadingKey,
}: ExamGraderLeftPanelProps) {
  return (
    <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <ExamSetupPanel
        classId={classId}
        classes={classes}
        date={date}
        examTitle={examTitle}
        onSelectClass={onSelectClass}
        setClassId={setClassId}
        setDate={setDate}
        setExamTitle={setExamTitle}
        setStudentId={setStudentId}
      />

      {/* KKM & Mode Hitung */}
      <KkmScoringPanel
        kkmInput={kkmInput}
        pointsInput={pointsInput}
        questionCountHintInput={questionCountHintInput}
        scoringMode={scoringMode}
        setKkmInput={setKkmInput}
        setPointsInput={setPointsInput}
        setQuestionCountHintInput={setQuestionCountHintInput}
        setScoringMode={setScoringMode}
      />

      {/* KUNCI JAWABAN MASTER (OTOMATIS DIBAWA) */}
      <AnswerKeyPanel
        activeKeyFileName={activeKeyFileName}
        activeKeyId={activeKeyId}
        activeKeyItems={activeKeyItems}
        activeSubject={activeSubject}
        answerKey={answerKey}
        deletingKeyId={deletingKeyId}
        examAnswerKeys={examAnswerKeys}
        handleDeleteActiveAnswerKey={handleDeleteActiveAnswerKey}
        handleManualKeyTextChange={handleManualKeyTextChange}
        handleSaveManualAnswerKey={handleSaveManualAnswerKey}
        handleSelectSavedKeyId={handleSelectSavedKeyId}
        handleUploadAnswerKey={handleUploadAnswerKey}
        keyFileInputRef={keyFileInputRef}
        savingKey={savingKey}
        setShowKeyEditor={setShowKeyEditor}
        showKeyEditor={showKeyEditor}
        subjectKeys={subjectKeys}
        uploadingKey={uploadingKey}
      />

      {/* Area Upload Foto / File Lembar Jawaban Siswa */}
      <SheetUploadPanel
        activeKeyItems={activeKeyItems}
        fileInputRef={fileInputRef}
        handleScanExamPhoto={handleScanExamPhoto}
        handleSelectPhoto={handleSelectPhoto}
        hasLoadedSheet={hasLoadedSheet}
        loadingSheetFile={loadingSheetFile}
        photoPreviewUrl={photoPreviewUrl}
        scanning={scanning}
        sheetFileKind={sheetFileKind}
        sheetFileName={sheetFileName}
        sheetFileSize={sheetFileSize}
        sheetPageCount={sheetPageCount}
        subjectTheme={subjectTheme}
      />
    </section>

  );
}
