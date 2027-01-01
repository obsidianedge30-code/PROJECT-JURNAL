import { useRef, useState } from 'react';
import { getTodayIsoDate } from '../../lib/validation';
import type { ClassRoom, ExamGradingQuestion, ExamScoringMode, TeacherProfile } from '../../types/pai';

export interface UseExamGraderLocalStateParams {
  classes: ClassRoom[];
  selectedClassId: string;
  profile: TeacherProfile | null;
}

export function useExamGraderLocalState({ classes, selectedClassId, profile }: UseExamGraderLocalStateParams) {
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

  return {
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
  };
}
