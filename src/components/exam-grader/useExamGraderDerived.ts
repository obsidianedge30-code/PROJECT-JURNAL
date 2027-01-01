import { useMemo } from 'react';
import { computeExamScore } from './examFilePrep';
import type { ClassRoom, ExamGradingQuestion, ExamScoringMode, Student } from '../../types/pai';

export interface UseExamGraderDerivedParams {
  classes: ClassRoom[];
  classId: string;
  students: Student[];
  kkmInput: string;
  pointsInput: string;
  questions: ExamGradingQuestion[];
  manualTotalQuestions: number;
  manualCorrectCount: number;
  manualBlankCount: number;
  scoringMode: ExamScoringMode;
}

export function useExamGraderDerived(params: UseExamGraderDerivedParams) {
  const { classes, classId, students, kkmInput, pointsInput, questions, manualTotalQuestions, manualCorrectCount, manualBlankCount, scoringMode } = params;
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

  return { activeClass, classStudents, parsedKkm, parsedPoints, liveStats };
}
