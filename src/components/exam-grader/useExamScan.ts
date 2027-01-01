import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { auth } from '../../lib/firebase';
import { parseClientAnswerKeyText } from './examFilePrep';
import type {
  ClassRoom,
  ExamAnswerKeyItem,
  ExamGradingQuestion,
  ExamScoringMode,
  Student,
} from '../../types/pai';

interface ScanApiResponse {
  result?: {
    studentNameDetected: string;
    classDetected: string;
    totalQuestions: number;
    correctCount: number;
    wrongCount: number;
    blankCount: number;
    score: number;
    passedKkm: boolean;
    summaryNote: string;
    questions: ExamGradingQuestion[];
  };
  error?: string;
}

interface UseExamScanParams {
  activeKeyItems: ExamAnswerKeyItem[];
  activeSubject: string;
  answerKey: string;
  classId: string;
  classes: ClassRoom[];
  examTitle: string;
  onSelectClass: (classId: string) => void;
  parsedKkm: number;
  parsedPoints: number;
  questionCountHintInput: string;
  scoringMode: ExamScoringMode;
  setClassId: Dispatch<SetStateAction<string>>;
  setEditingRecordId: Dispatch<SetStateAction<string | null>>;
  setErrorMsg: Dispatch<SetStateAction<string | null>>;
  setManualBlankCount: Dispatch<SetStateAction<number>>;
  setManualCorrectCount: Dispatch<SetStateAction<number>>;
  setManualTotalQuestions: Dispatch<SetStateAction<number>>;
  setNoticeMsg: Dispatch<SetStateAction<string | null>>;
  setQuestions: Dispatch<SetStateAction<ExamGradingQuestion[]>>;
  setSavedAssessmentId: Dispatch<SetStateAction<string>>;
  setStudentId: Dispatch<SetStateAction<string>>;
  setStudentName: Dispatch<SetStateAction<string>>;
  setSummaryNote: Dispatch<SetStateAction<string>>;
  sheetBase64: string;
  sheetFileName: string;
  sheetMimeType: string;
  sheetPageImages: Array<{ pageNum: number; base64Jpeg: string }>;
  sheetTextFallback: string;
  students: Student[];
}

export function useExamScan({
  activeKeyItems,
  activeSubject,
  answerKey,
  classId,
  classes,
  examTitle,
  onSelectClass,
  parsedKkm,
  parsedPoints,
  questionCountHintInput,
  scoringMode,
  setClassId,
  setEditingRecordId,
  setErrorMsg,
  setManualBlankCount,
  setManualCorrectCount,
  setManualTotalQuestions,
  setNoticeMsg,
  setQuestions,
  setSavedAssessmentId,
  setStudentId,
  setStudentName,
  setSummaryNote,
  sheetBase64,
  sheetFileName,
  sheetMimeType,
  sheetPageImages,
  sheetTextFallback,
  students,
}: UseExamScanParams) {
const [scanning, setScanning] = useState(false);

const tryAutoMatchStudent = (detectedName: string, targetClassId: string) => {
  const cleaned = detectedName.trim().toLowerCase();
  if (!cleaned) return null;
  const pool = targetClassId
    ? students.filter((s) => s.classId === targetClassId)
    : students;
  return (
    pool.find((s) => s.name.toLowerCase() === cleaned) ||
    pool.find(
      (s) =>
        s.name.toLowerCase().includes(cleaned) || cleaned.includes(s.name.toLowerCase())
    ) ||
    null
  );
};

const hasLoadedSheet = Boolean(sheetBase64 || sheetTextFallback || sheetPageImages.length > 0);

const handleScanExamPhoto = async () => {
  if (!hasLoadedSheet) {
    setErrorMsg('Pilih foto atau file lembar ulangan siswa terlebih dahulu.');
    return;
  }

  setScanning(true);
  setErrorMsg(null);
  setNoticeMsg(null);

  try {
    const token = await auth.currentUser?.getIdToken();
    if (!token) {
      throw new Error('Sesi akun tidak ditemukan. Silakan masuk ulang.');
    }

    const effectiveKeyItems =
      activeKeyItems.length > 0 ? activeKeyItems : parseClientAnswerKeyText(answerKey);
    const hintNum = Number(questionCountHintInput);

    const res = await fetch('/api/exam-grader/scan', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        dataBase64: sheetBase64,
        imageBase64: sheetBase64,
        fileName: sheetFileName,
        mimeType: sheetMimeType,
        extractedTextFallback: sheetTextFallback,
        extractedPageImages: sheetPageImages,
        examTitle: examTitle.trim() || 'Ulangan Harian',
        subject: activeSubject,
        scoringMode,
        pointsPerCorrect: parsedPoints,
        questionCountHint: Number.isFinite(hintNum) && hintNum > 0 ? Math.round(hintNum) : 0,
        answerKey: answerKey.trim(),
        answerKeyItems: effectiveKeyItems,
        kkm: parsedKkm,
      }),
    });

    const payload = (await res.json()) as ScanApiResponse;
    if (!res.ok || !payload.result) {
      throw new Error(payload.error || 'Gagal membaca foto lembar ulangan.');
    }

    const r = payload.result;
    setEditingRecordId(null);
    setSavedAssessmentId('');
    setQuestions(r.questions || []);
    setManualTotalQuestions(r.totalQuestions);
    setManualCorrectCount(r.correctCount);
    setManualBlankCount(r.blankCount);
    setSummaryNote(r.summaryNote || '');

    let resolvedClassId = classId;
    if (r.classDetected) {
      const clsMatch = classes.find(
        (c) =>
          c.name.toLowerCase() === r.classDetected.trim().toLowerCase() ||
          r.classDetected.toLowerCase().includes(c.name.toLowerCase())
      );
      if (clsMatch) {
        resolvedClassId = clsMatch.id;
        setClassId(clsMatch.id);
        onSelectClass(clsMatch.id);
      }
    }

    const matchedStu = tryAutoMatchStudent(r.studentNameDetected, resolvedClassId);
    if (matchedStu) {
      setStudentId(matchedStu.id);
      setStudentName(matchedStu.name);
    } else {
      setStudentId('');
      setStudentName(r.studentNameDetected || '');
    }

    const keySuffix =
      effectiveKeyItems.length > 0
        ? ` dengan pencocokan Kunci Jawaban Master (${effectiveKeyItems.length} nomor)`
        : '';
    setNoticeMsg(
      `Foto berhasil dibaca (${r.totalQuestions} soal)${keySuffix}. Silakan cek hasil di sebelah kanan lalu simpan.`
    );
  } catch (err) {
    setErrorMsg(
      err instanceof Error ? err.message : 'Terjadi kesalahan saat memeriksa foto ulangan.'
    );
  } finally {
    setScanning(false);
  }
};

return {
  handleScanExamPhoto,
  hasLoadedSheet,
  scanning,
};
}
