import { extractMcqLetter, type ServerAnswerKeyItem } from './examGraderCore.ts';

export interface ExamScanQuestion {
  number: number;
  studentAnswer: string;
  correctAnswer: string;
  status: 'benar' | 'salah' | 'kosong' | 'perlu_cek';
  note: string;
}

export interface BuildExamScanResultArgs {
  parsed: { detectedQuestionCount?: unknown; questions?: unknown };
  structuredKeyItems: ServerAnswerKeyItem[];
  effectiveCountHint: number;
  scoringMode: string;
  pointsPerCorrect: number;
}

export function buildExamScanResult(args: BuildExamScanResultArgs) {
  const { parsed, structuredKeyItems, effectiveCountHint, scoringMode, pointsPerCorrect } = args;

  const rawQuestions = Array.isArray(parsed.questions) ? parsed.questions.slice(0, 200) : [];
  const validStatuses = new Set(['benar', 'salah', 'kosong', 'perlu_cek']);
  const questionMap = new Map<
    number,
    {
      number: number;
      studentAnswer: string;
      correctAnswer: string;
      status: 'benar' | 'salah' | 'kosong' | 'perlu_cek';
      note: string;
    }
  >();

  rawQuestions.forEach((item, idx) => {
    const q = (item || {}) as Record<string, unknown>;
    const qNumRaw = Number(q.number);
    const qNum = Number.isFinite(qNumRaw) && qNumRaw > 0 ? Math.round(qNumRaw) : idx + 1;
    const statusStr =
      typeof q.status === 'string' && validStatuses.has(q.status) ? q.status : 'perlu_cek';
    questionMap.set(qNum, {
      number: qNum,
      studentAnswer:
        typeof q.studentAnswer === 'string' && q.studentAnswer.trim()
          ? q.studentAnswer.trim().slice(0, 120)
          : '-',
      correctAnswer:
        typeof q.correctAnswer === 'string' && q.correctAnswer.trim()
          ? q.correctAnswer.trim().slice(0, 120)
          : '-',
      status: statusStr as 'benar' | 'salah' | 'kosong' | 'perlu_cek',
      note: typeof q.note === 'string' ? q.note.trim().slice(0, 160) : '',
    });
  });

  // Verifikasi deterministik 100% terhadap Kunci Jawaban Master (khusus PG & kelengkapan nomor)
  if (structuredKeyItems.length > 0) {
    const blankTokens = new Set(['-', 'kosong', 'tidak dijawab', 'tidak ada', 'blank', '']);
    for (const keyItem of structuredKeyItems) {
      const existingQ = questionMap.get(keyItem.number) || {
        number: keyItem.number,
        studentAnswer: '-',
        correctAnswer: keyItem.answer,
        status: 'kosong' as const,
        note: 'Nomor tidak terbaca / kosong pada lembar',
      };

      // Kunci jawaban selalu disinkronkan langsung dari Master Key
      existingQ.correctAnswer = keyItem.answer.slice(0, 120);

      const stuClean = existingQ.studentAnswer.trim();
      const stuLower = stuClean.toLowerCase();
      if (blankTokens.has(stuLower)) {
        existingQ.studentAnswer = '-';
        existingQ.status = 'kosong';
      } else {
        const keyLetter = extractMcqLetter(keyItem.answer);
        if (keyLetter) {
          const stuLetter = extractMcqLetter(stuClean);
          if (stuLetter) {
            existingQ.studentAnswer = stuLetter;
            existingQ.status = stuLetter === keyLetter ? 'benar' : 'salah';
          }
        }
      }

      questionMap.set(keyItem.number, existingQ);
    }
  }

  const questions = Array.from(questionMap.values()).sort((a, b) => a.number - b.number);

  const detectedCountRaw = Number(parsed.detectedQuestionCount);
  const totalQuestions = Math.max(
    1,
    Math.min(
      200,
      effectiveCountHint > 0
        ? Math.max(effectiveCountHint, questions.length)
        : questions.length > 0
          ? questions.length
          : Number.isFinite(detectedCountRaw) && detectedCountRaw > 0
            ? Math.round(detectedCountRaw)
            : 1
    )
  );

  const correctCount = questions.filter((q) => q.status === 'benar').length;
  const blankCount = questions.filter((q) => q.status === 'kosong').length;
  const wrongCount = Math.max(0, totalQuestions - correctCount - blankCount);

  const score =
    scoringMode === 'per_question'
      ? Math.min(100, Math.round(correctCount * pointsPerCorrect * 10) / 10)
      : Math.min(100, Math.round((correctCount / totalQuestions) * 1000) / 10);

  return { questions, totalQuestions, correctCount, blankCount, wrongCount, score };
}
