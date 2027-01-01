import { useEffect, useMemo, useState } from 'react';
import { downloadCsv } from '../../lib/csvExport';
import { fetchGradesForClass, saveStudentGradesBatch } from '../../lib/firestoreService';
import type { Assessment, ClassRoom, Student, StudentGrade } from '../../types/pai';

interface UseGradebookGradesParams {
  activeClass: ClassRoom | null;
  activeSubject: string;
  assessments: Assessment[];
  classAssessments: Assessment[];
  classStudents: Student[];
  kktp: number;
  uid: string;
}

export function useGradebookGrades({
  activeClass,
  activeSubject,
  assessments,
  classAssessments,
  classStudents,
  kktp,
  uid,
}: UseGradebookGradesParams) {

const [grades, setGrades] = useState<StudentGrade[]>([]);
const [draftScores, setDraftScores] = useState<Record<string, string>>({});
const [loadingGrades, setLoadingGrades] = useState(false);
const [savingGrades, setSavingGrades] = useState(false);
const [savedNotice, setSavedNotice] = useState<string | null>(null);

useEffect(() => {
  if (!activeClass) return;
  let cancelled = false;
  setLoadingGrades(true);
  fetchGradesForClass(uid, activeClass.id)
    .then((rows) => {
      if (cancelled) return;
      setGrades(rows);
      const map: Record<string, string> = {};
      rows.forEach((g) => {
        map[`${g.assessmentId}_${g.studentId}`] = String(g.score);
      });
      setDraftScores(map);
    })
    .finally(() => {
      if (!cancelled) setLoadingGrades(false);
    });

  return () => {
    cancelled = true;
  };
}, [activeClass, uid, assessments]);

const existingKeys = useMemo(() => {
  const s = new Set<string>();
  grades.forEach((g) => s.add(`${g.assessmentId}_${g.studentId}`));
  return s;
}, [grades]);

const handleSaveScores = async () => {
  if (!activeClass) return;
  const updates: {
    assessmentId: string;
    studentId: string;
    score: number;
    note?: string;
    exists: boolean;
  }[] = [];

  classAssessments.forEach((ass) => {
    classStudents.forEach((stu) => {
      const key = `${ass.id}_${stu.id}`;
      const raw = draftScores[key];
      if (raw === undefined || raw.trim() === '') return;
      const num = Number(raw);
      if (!Number.isFinite(num)) return;
      const clamped = Math.min(100, Math.max(0, num));
      const existingGrade = grades.find(
        (g) => g.assessmentId === ass.id && g.studentId === stu.id
      );
      if (!existingGrade || existingGrade.score !== clamped) {
        updates.push({
          assessmentId: ass.id,
          studentId: stu.id,
          score: clamped,
          note: existingGrade?.note || '',
          exists: existingKeys.has(key),
        });
      }
    });
  });

  if (updates.length === 0) {
    setSavedNotice('Tidak ada perubahan nilai baru untuk disimpan.');
    return;
  }

  setSavingGrades(true);
  setSavedNotice(null);
  try {
    await saveStudentGradesBatch(uid, activeClass.id, updates);
    const refreshed = await fetchGradesForClass(uid, activeClass.id);
    setGrades(refreshed);
    setSavedNotice(`${updates.length} data nilai berhasil disimpan ke database.`);
  } finally {
    setSavingGrades(false);
  }
};

const computeAverage = (studentId: string): number | null => {
  let weightedSum = 0;
  let totalWeight = 0;
  let simpleSum = 0;
  let simpleCount = 0;

  classAssessments.forEach((ass) => {
    const val = draftScores[`${ass.id}_${studentId}`];
    if (val === undefined || val.trim() === '') return;
    const num = Number(val);
    if (!Number.isFinite(num)) return;
    simpleSum += num;
    simpleCount += 1;
    if (ass.weight > 0) {
      weightedSum += num * ass.weight;
      totalWeight += ass.weight;
    }
  });

  if (simpleCount === 0) return null;
  if (totalWeight > 0) {
    return Math.round((weightedSum / totalWeight) * 10) / 10;
  }
  return Math.round((simpleSum / simpleCount) * 10) / 10;
};

const handleExportCsv = () => {
  if (!activeClass) return;
  const safeSubject = activeSubject.replace(/[^a-zA-Z0-9]+/g, '_');
  const headers = [
    'No',
    'NIS',
    'Nama Siswa',
    'Mata Pelajaran',
    ...classAssessments.map((a) => `${a.title} (${a.category})`),
    'Rata-rata',
    `Status (KKTP ${kktp})`,
  ];
  const rows = classStudents.map((stu, idx) => {
    const avg = computeAverage(stu.id);
    const status =
      avg === null ? 'Belum dinilai' : avg >= kktp ? 'Tuntas' : 'Perlu Bimbingan';
    return [
      idx + 1,
      stu.nis || '-',
      stu.name,
      activeSubject,
      ...classAssessments.map((a) => draftScores[`${a.id}_${stu.id}`] ?? ''),
      avg ?? '-',
      status,
    ];
  });
  downloadCsv(`Daftar_Nilai_${safeSubject}_${activeClass.name}.csv`, headers, rows);
};

return {
    computeAverage,
    draftScores,
    handleExportCsv,
    handleSaveScores,
    loadingGrades,
    savedNotice,
    savingGrades,
    setDraftScores,
    setSavedNotice,
  };
}
