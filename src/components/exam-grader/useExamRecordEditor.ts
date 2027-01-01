import type { Dispatch, SetStateAction } from 'react';
import type { Assessment, ClassRoom, ExamAnswerKeyItem, ExamGradingQuestion, ExamGradingRecord, ExamScoringMode } from '../../types/pai';

export interface LiveStats {
  total: number;
  correct: number;
  wrong: number;
  blank: number;
  needReview: number;
  score: number;
  passedKkm: boolean;
}

export interface UseExamRecordActionsParams {
  uid: string;
  subjects: string[];
  activeSubject: string;
  activeClass: ClassRoom | null;
  studentName: string;
  studentId: string;
  examTitle: string;
  date: string;
  assessments: Assessment[];
  liveStats: LiveStats;
  answerKey: string;
  summaryNote: string;
  savedAssessmentId: string;
  questions: ExamGradingQuestion[];
  editingRecordId: string | null;
  parsedKkm: number;
  scoringMode: ExamScoringMode;
  parsedPoints: number;
  activeKeyItems: ExamAnswerKeyItem[];
  onRefreshAll: () => Promise<void>;
  onSelectSubject: (subject: string) => void;
  examGradings: ExamGradingRecord[];
  setQuestions: Dispatch<SetStateAction<ExamGradingQuestion[]>>;
  setManualTotalQuestions: Dispatch<SetStateAction<number>>;
  setManualCorrectCount: Dispatch<SetStateAction<number>>;
  setManualBlankCount: Dispatch<SetStateAction<number>>;
  setSummaryNote: Dispatch<SetStateAction<string>>;
  setSavedAssessmentId: Dispatch<SetStateAction<string>>;
  setEditingRecordId: Dispatch<SetStateAction<string | null>>;
  setStudentId: Dispatch<SetStateAction<string>>;
  setStudentName: Dispatch<SetStateAction<string>>;
  setExamTitle: Dispatch<SetStateAction<string>>;
  setDate: Dispatch<SetStateAction<string>>;
  setClassId: Dispatch<SetStateAction<string>>;
  setKkmInput: Dispatch<SetStateAction<string>>;
  setScoringMode: Dispatch<SetStateAction<ExamScoringMode>>;
  setPointsInput: Dispatch<SetStateAction<string>>;
  setAnswerKey: Dispatch<SetStateAction<string>>;
  setActiveKeyItems: Dispatch<SetStateAction<ExamAnswerKeyItem[]>>;
  setErrorMsg: Dispatch<SetStateAction<string | null>>;
  setNoticeMsg: Dispatch<SetStateAction<string | null>>;
  setPhotoPreviewUrl: Dispatch<SetStateAction<string>>;
  setSheetBase64: Dispatch<SetStateAction<string>>;
  setSheetFileName: Dispatch<SetStateAction<string>>;
  setSheetFileSize: Dispatch<SetStateAction<number>>;
  setSheetTextFallback: Dispatch<SetStateAction<string>>;
  setSheetPageImages: Dispatch<SetStateAction<Array<{ pageNum: number; base64Jpeg: string }>>>;
  setSheetPageCount: Dispatch<SetStateAction<number>>;
}


import { useExamQuestionRows } from './useExamQuestionRows';
import { useExamRecordLoad } from './useExamRecordLoad';
import { useExamRecordSave } from './useExamRecordSave';

export function useExamRecordEditor({
  uid,
  subjects,
  activeSubject,
  activeClass,
  studentName,
  studentId,
  examTitle,
  date,
  assessments,
  liveStats,
  answerKey,
  summaryNote,
  savedAssessmentId,
  questions,
  editingRecordId,
  parsedKkm,
  scoringMode,
  parsedPoints,
  activeKeyItems,
  onRefreshAll,
  onSelectSubject,
  setQuestions,
  setManualTotalQuestions,
  setManualCorrectCount,
  setManualBlankCount,
  setSummaryNote,
  setSavedAssessmentId,
  setEditingRecordId,
  setStudentId,
  setStudentName,
  setExamTitle,
  setDate,
  setClassId,
  setKkmInput,
  setScoringMode,
  setPointsInput,
  setAnswerKey,
  setActiveKeyItems,
  setErrorMsg,
  setNoticeMsg,
  setPhotoPreviewUrl,
  setSheetBase64,
  setSheetFileName,
  setSheetFileSize,
  setSheetTextFallback,
  setSheetPageImages,
  setSheetPageCount,
}: UseExamRecordActionsParams) {

const { handleAddBlankQuestionRow, handleQuestionStatusChange, handleQuestionStudentAnswerChange } = useExamQuestionRows({
  activeKeyItems,
  setQuestions,
});

const { handleSaveRecord, saving } = useExamRecordSave({
  uid,
  subjects,
  activeSubject,
  activeClass,
  studentName,
  studentId,
  examTitle,
  date,
  assessments,
  liveStats,
  answerKey,
  summaryNote,
  savedAssessmentId,
  questions,
  editingRecordId,
  parsedKkm,
  scoringMode,
  parsedPoints,
  onRefreshAll,
  setSavedAssessmentId,
  setEditingRecordId,
  setErrorMsg,
  setNoticeMsg,
});

const { handleLoadHistoryRecord, handleResetForm } = useExamRecordLoad({
  subjects,
  activeKeyItems,
  onSelectSubject,
  setQuestions,
  setManualTotalQuestions,
  setManualCorrectCount,
  setManualBlankCount,
  setSummaryNote,
  setSavedAssessmentId,
  setEditingRecordId,
  setStudentId,
  setStudentName,
  setExamTitle,
  setDate,
  setClassId,
  setKkmInput,
  setScoringMode,
  setPointsInput,
  setAnswerKey,
  setActiveKeyItems,
  setErrorMsg,
  setNoticeMsg,
  setPhotoPreviewUrl,
  setSheetBase64,
  setSheetFileName,
  setSheetFileSize,
  setSheetTextFallback,
  setSheetPageImages,
  setSheetPageCount,
});

return {
  handleAddBlankQuestionRow,
  handleLoadHistoryRecord,
  handleQuestionStatusChange,
  handleQuestionStudentAnswerChange,
  handleResetForm,
  handleSaveRecord,
  saving,
};
}
