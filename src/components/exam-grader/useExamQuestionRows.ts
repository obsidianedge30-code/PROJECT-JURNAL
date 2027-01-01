import type { Dispatch, SetStateAction } from 'react';
import { extractMcqLetterClient } from './examFilePrep';
import type { ExamAnswerKeyItem, ExamGradingQuestion, ExamQuestionStatus } from '../../types/pai';

export interface UseExamQuestionRowsParams {
  setQuestions: Dispatch<SetStateAction<ExamGradingQuestion[]>>;
  activeKeyItems: ExamAnswerKeyItem[];
}

export function useExamQuestionRows({ setQuestions, activeKeyItems }: UseExamQuestionRowsParams) {
  const handleQuestionStatusChange = (index: number, nextStatus: ExamQuestionStatus) => {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === index ? { ...q, status: nextStatus } : q))
    );
  };

  const handleQuestionStudentAnswerChange = (index: number, nextAns: string) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== index) return q;
        const cleanNext = nextAns.slice(0, 120);
        const trimmed = cleanNext.trim();
        let nextStatus = q.status;

        if (!trimmed || trimmed === '-') {
          nextStatus = 'kosong';
        } else {
          const stuLetter = extractMcqLetterClient(trimmed);
          const keyLetter = extractMcqLetterClient(q.correctAnswer || '');
          if (stuLetter && keyLetter) {
            nextStatus = stuLetter === keyLetter ? 'benar' : 'salah';
          }
        }

        return { ...q, studentAnswer: cleanNext, status: nextStatus };
      })
    );
  };

  const handleAddBlankQuestionRow = () => {
    setQuestions((prev) => {
      const nextNumber = prev.length + 1;
      const keyMatch = activeKeyItems.find((k) => k.number === nextNumber);
      return [
        ...prev,
        {
          number: nextNumber,
          studentAnswer: '-',
          correctAnswer: keyMatch?.answer || '-',
          status: keyMatch ? 'kosong' : 'benar',
          note: '',
        },
      ];
    });
  };

  return { handleAddBlankQuestionRow, handleQuestionStatusChange, handleQuestionStudentAnswerChange };
}
