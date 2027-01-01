import type { Dispatch, SetStateAction } from 'react';
import { getTodayIsoDate } from '../../lib/validation';
import { parseClientAnswerKeyText } from './examFilePrep';
import type {
  ExamAnswerKeyItem,
  ExamGradingQuestion,
  ExamGradingRecord,
  ExamScoringMode,
} from '../../types/pai';

export interface UseExamRecordLoadParams {
    subjects: string[];
    activeKeyItems: ExamAnswerKeyItem[];
    onSelectSubject: (subject: string) => void;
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

export function useExamRecordLoad(params: UseExamRecordLoadParams) {
  const {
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
  } = params;

  const handleLoadHistoryRecord = (rec: ExamGradingRecord) => {
    setEditingRecordId(rec.id);
    setExamTitle(rec.examTitle);
    if (rec.subject && subjects.includes(rec.subject)) {
      onSelectSubject(rec.subject);
    }
    setDate(rec.date || getTodayIsoDate());
    setClassId(rec.classId || '');
    setStudentId(rec.studentId || '');
    setStudentName(rec.studentName);
    setKkmInput(String(rec.kkm));
    setScoringMode(rec.scoringMode);
    setPointsInput(String(rec.pointsPerCorrect));
    if (rec.answerKey) {
      setAnswerKey(rec.answerKey);
      setActiveKeyItems(parseClientAnswerKeyText(rec.answerKey));
    }
    setSummaryNote(rec.summaryNote || '');
    setSavedAssessmentId(rec.savedAssessmentId || '');
    setManualTotalQuestions(rec.totalQuestions);
    setManualCorrectCount(rec.correctCount);
    setManualBlankCount(rec.blankCount);
    try {
      const parsed = JSON.parse(rec.questionsJson || '[]') as ExamGradingQuestion[];
      setQuestions(Array.isArray(parsed) ? parsed : []);
    } catch {
      setQuestions([]);
    }
    setPhotoPreviewUrl('');
    setSheetBase64('');
    setSheetFileName('');
    setSheetFileSize(0);
    setSheetTextFallback('');
    setSheetPageImages([]);
    setSheetPageCount(0);
    setErrorMsg(null);
    setNoticeMsg(`Memuat hasil pemeriksaan ${rec.studentName}.`);
  };

  // Lembar Baru mempertahankan Kunci Jawaban Master & aturan nilai agar tinggal foto lembar siswa berikutnya

  const handleResetForm = () => {
    setEditingRecordId(null);
    setStudentId('');
    setStudentName('');
    setQuestions([]);
    setManualTotalQuestions(Math.max(1, activeKeyItems.length || 10));
    setManualCorrectCount(0);
    setManualBlankCount(0);
    setSummaryNote('');
    setSavedAssessmentId('');
    setPhotoPreviewUrl('');
    setSheetBase64('');
    setSheetFileName('');
    setSheetFileSize(0);
    setSheetTextFallback('');
    setSheetPageImages([]);
    setSheetPageCount(0);
    setErrorMsg(null);
    setNoticeMsg(
      activeKeyItems.length > 0
        ? `Siap memeriksa lembar berikutnya · Kunci jawaban (${activeKeyItems.length} soal) tetap terbawa otomatis.`
        : null
    );
  };

  return { handleLoadHistoryRecord, handleResetForm };
}
