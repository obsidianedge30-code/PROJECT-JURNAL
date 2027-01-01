export type ExamQuestionStatus = 'benar' | 'salah' | 'kosong' | 'perlu_cek';

export interface ExamGradingQuestion {
  number: number;
  studentAnswer: string;
  correctAnswer: string;
  status: ExamQuestionStatus;
  note?: string;
}

export type ExamScoringMode = 'per_question' | 'auto_100';

export interface ExamGradingRecord {
  id: string;
  ownerId: string;
  examTitle: string;
  subject: string;
  classId?: string;
  className?: string;
  studentId?: string;
  studentName: string;
  date: string;
  kkm: number;
  scoringMode: ExamScoringMode;
  pointsPerCorrect: number;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  score: number;
  passedKkm: boolean;
  answerKey?: string;
  summaryNote?: string;
  questionsJson: string;
  savedAssessmentId?: string;
}

export interface ExamAnswerKeyItem {
  number: number;
  answer: string;
  questionType?: 'pg' | 'isian' | 'uraian';
}

export interface ExamAnswerKey {
  id: string;
  ownerId: string;
  title: string;
  subject: string;
  totalQuestions: number;
  keyText: string;
  sourceFileName?: string;
  items: ExamAnswerKeyItem[];
}
