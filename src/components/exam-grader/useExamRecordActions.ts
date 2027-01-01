import { useMemo, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { downloadCsv } from '../../lib/csvExport';
import {
  createAssessment,
  deleteExamGrading,
  saveExamGrading,
  saveStudentGradesBatch,
} from '../../lib/firestoreService';
import { getTodayIsoDate } from '../../lib/validation';
import { extractMcqLetterClient, parseClientAnswerKeyText } from './examFilePrep';
import type {
  Assessment,
  ClassRoom,
  ExamAnswerKeyItem,
  ExamGradingQuestion,
  ExamGradingRecord,
  ExamQuestionStatus,
  ExamScoringMode,
} from '../../types/pai';
import { subjectUsesPaiElements } from '../../types/pai';

export interface LiveStats {
  total: number;
  correct: number;
  wrong: number;
  blank: number;
  needReview: number;
  score: number;
  passedKkm: boolean;
}

interface UseExamRecordActionsParams {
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

export function useExamRecordActions({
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
  examGradings,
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
const [saving, setSaving] = useState(false);

const [deletingId, setDeletingId] = useState<string | null>(null);

const [historySearch, setHistorySearch] = useState('');

const [historyClassFilter, setHistoryClassFilter] = useState('ALL');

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

const handleSaveRecord = async (pushToGradebook: boolean) => {
  const cleanStudentName = studentName.trim();
  if (!cleanStudentName) {
    setErrorMsg('Isi atau pilih nama siswa terlebih dahulu sebelum menyimpan.');
    return;
  }

  if (pushToGradebook && (!activeClass || !studentId)) {
    setErrorMsg(
      'Untuk memasukkan ke Daftar Nilai, pilih Kelas dan cocokkan Nama Siswa dari daftar kelas terlebih dahulu.'
    );
    return;
  }

  setSaving(true);
  setErrorMsg(null);
  setNoticeMsg(null);

  try {
    let targetAssessmentId = savedAssessmentId;

    if (pushToGradebook && activeClass && studentId) {
      const cleanTitle = (examTitle.trim() || 'Ulangan Harian').slice(0, 120);
      const existingAss =
        assessments.find((a) => a.id === savedAssessmentId) ||
        assessments.find(
          (a) =>
            a.classId === activeClass.id &&
            (a.subject || subjects[0]) === activeSubject &&
            a.title.toLowerCase() === cleanTitle.toLowerCase()
        );

      if (existingAss) {
        targetAssessmentId = existingAss.id;
      } else {
        targetAssessmentId = await createAssessment(uid, {
          classId: activeClass.id,
          className: activeClass.name,
          subject: activeSubject,
          title: cleanTitle,
          category: 'Sumatif',
          elementPai: subjectUsesPaiElements(activeSubject) ? "Al-Qur'an dan Hadis" : 'Umum',
          date,
          maxScore: 100,
          weight: 30,
        });
      }

      await saveStudentGradesBatch(uid, activeClass.id, [
        {
          assessmentId: targetAssessmentId,
          studentId,
          score: liveStats.score,
          note: `Dari Pemeriksaan Foto (${liveStats.correct}/${liveStats.total} benar)`,
          exists: false,
        },
      ]);
      setSavedAssessmentId(targetAssessmentId);
    }

    const savedId = await saveExamGrading(
      uid,
      {
        examTitle: examTitle.trim() || 'Ulangan Harian',
        subject: activeSubject,
        classId: activeClass?.id || '',
        className: activeClass?.name || '',
        studentId: studentId || '',
        studentName: cleanStudentName,
        date,
        kkm: parsedKkm,
        scoringMode,
        pointsPerCorrect: parsedPoints,
        totalQuestions: liveStats.total,
        correctCount: liveStats.correct,
        wrongCount: liveStats.wrong,
        blankCount: liveStats.blank,
        score: liveStats.score,
        passedKkm: liveStats.passedKkm,
        answerKey: answerKey.trim(),
        summaryNote: summaryNote.trim(),
        questionsJson: JSON.stringify(questions).slice(0, 6000),
        savedAssessmentId: targetAssessmentId,
      },
      editingRecordId || undefined
    );

    setEditingRecordId(savedId);
    await onRefreshAll();
    setNoticeMsg(
      pushToGradebook
        ? `Nilai ${liveStats.score} untuk ${cleanStudentName} berhasil disimpan dan masuk ke Daftar Nilai.`
        : `Hasil ulangan ${cleanStudentName} (${liveStats.score}) berhasil disimpan ke riwayat.`
    );
  } catch (err) {
    setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan hasil ulangan.');
  } finally {
    setSaving(false);
  }
};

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

const handleDeleteHistory = async (id: string) => {
  if (deletingId) return;
  setDeletingId(id);
  try {
    await deleteExamGrading(id);
    if (editingRecordId === id) {
      handleResetForm();
    }
    await onRefreshAll();
  } finally {
    setDeletingId(null);
  }
};

const filteredHistory = useMemo(() => {
  const q = historySearch.trim().toLowerCase();
  return examGradings.filter((item) => {
    if (historyClassFilter !== 'ALL' && (item.classId || '') !== historyClassFilter) return false;
    if (
      q &&
      !item.studentName.toLowerCase().includes(q) &&
      !item.examTitle.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });
}, [examGradings, historySearch, historyClassFilter]);

const handleExportHistoryCsv = () => {
  const headers = [
    'No',
    'Tanggal',
    'Judul Ulangan',
    'Mata Pelajaran',
    'Kelas',
    'Nama Siswa',
    'Benar',
    'Salah',
    'Kosong',
    'Total Soal',
    'Nilai',
    'KKM',
    'Ketuntasan',
  ];
  const rows = filteredHistory.map((r, idx) => [
    idx + 1,
    r.date,
    r.examTitle,
    r.subject,
    r.className || '-',
    r.studentName,
    r.correctCount,
    r.wrongCount,
    r.blankCount,
    r.totalQuestions,
    r.score,
    r.kkm,
    r.passedKkm ? 'Tuntas' : 'Remedial',
  ]);
  downloadCsv('Rekap_Periksa_Ulangan.csv', headers, rows);
};

return {
  deletingId,
  filteredHistory,
  handleAddBlankQuestionRow,
  handleDeleteHistory,
  handleExportHistoryCsv,
  handleLoadHistoryRecord,
  handleQuestionStatusChange,
  handleQuestionStudentAnswerChange,
  handleResetForm,
  handleSaveRecord,
  historyClassFilter,
  historySearch,
  saving,
  setHistoryClassFilter,
  setHistorySearch,
};
}
