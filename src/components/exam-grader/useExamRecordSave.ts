import { useState } from 'react';
import { createAssessment, saveExamGrading, saveStudentGradesBatch } from '../../lib/firestoreService';
import { subjectUsesPaiElements } from '../../types/pai';
import type { Dispatch, SetStateAction } from 'react';
import type {
  Assessment,
  ClassRoom,
  ExamGradingQuestion,
  ExamScoringMode,
} from '../../types/pai';
import type { LiveStats } from './useExamRecordEditor';

export interface UseExamRecordSaveParams {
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
    onRefreshAll: () => Promise<void>;
    setSavedAssessmentId: Dispatch<SetStateAction<string>>;
    setEditingRecordId: Dispatch<SetStateAction<string | null>>;
    setErrorMsg: Dispatch<SetStateAction<string | null>>;
    setNoticeMsg: Dispatch<SetStateAction<string | null>>;
}

export function useExamRecordSave(params: UseExamRecordSaveParams) {
  const {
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
  } = params;
  const [saving, setSaving] = useState(false);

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

  return { handleSaveRecord, saving };
}
