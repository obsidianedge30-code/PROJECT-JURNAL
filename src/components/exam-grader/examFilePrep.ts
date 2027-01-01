import type { ExamScoringMode } from '../../types/pai';

export { extractMcqLetterClient, parseClientAnswerKeyText } from './examAnswerKeyPrep';
export {
  decodeTiffFileToJpeg,
  fileToBase64,
  prepareExamImageFromBlob,
  prepareUniversalExamFile,
  type PreparedExamFilePayload,
} from './examImagePrep';

export function computeExamScore(
  correctCount: number,
  totalQuestions: number,
  scoringMode: ExamScoringMode,
  pointsPerCorrect: number
): number {
  const safeTotal = Math.max(1, totalQuestions);
  const safeCorrect = Math.max(0, correctCount);
  if (scoringMode === 'per_question') {
    return Math.min(100, Math.round(safeCorrect * pointsPerCorrect * 10) / 10);
  }
  return Math.min(100, Math.round((safeCorrect / safeTotal) * 1000) / 10);
}

