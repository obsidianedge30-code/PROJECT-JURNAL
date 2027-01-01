import { useEffect, useMemo, useState } from 'react';
import { downloadCsv } from '../../lib/csvExport';
import { fetchAllAttendanceEntriesForClass } from '../../lib/firestoreService';
import type { AttendanceEntry, AttendanceSession, ClassRoom, Student } from '../../types/pai';

interface UseAttendanceRekapParams {
  uid: string;
  subView: 'catat' | 'riwayat' | 'rekap';
  activeClass: ClassRoom | null;
  activeSubject: string;
  classStudents: Student[];
  classSessions: AttendanceSession[];
  sessions: AttendanceSession[];
}

export function useAttendanceRekap({
  uid,
  subView,
  activeClass,
  activeSubject,
  classStudents,
  classSessions,
  sessions,
}: UseAttendanceRekapParams) {
// --- Rekap Kehadiran Siswa State ---
const [rekapEntries, setRekapEntries] = useState<AttendanceEntry[]>([]);
const [loadingRekap, setLoadingRekap] = useState(false);
const [rekapMonth, setRekapMonth] = useState<string>('ALL');

useEffect(() => {
  if (subView !== 'rekap' || !activeClass) return;
  let cancelled = false;
  setLoadingRekap(true);
  fetchAllAttendanceEntriesForClass(uid, activeClass.id)
    .then((entries) => {
      if (!cancelled) setRekapEntries(entries);
    })
    .finally(() => {
      if (!cancelled) setLoadingRekap(false);
    });
  return () => {
    cancelled = true;
  };
}, [subView, activeClass, activeSubject, uid, sessions]);

const rekapMonths = useMemo(() => {
  const months = new Set<string>();
  classSessions.forEach((s) => {
    if (s.date) months.add(s.date.slice(0, 7));
  });
  return [...months].sort().reverse();
}, [classSessions]);

const effectiveRekapMonth =
  rekapMonth !== 'ALL' && rekapMonths.includes(rekapMonth) ? rekapMonth : 'ALL';

const rekapFilteredSessions = useMemo(
  () =>
    effectiveRekapMonth === 'ALL'
      ? classSessions
      : classSessions.filter((s) => s.date.startsWith(effectiveRekapMonth)),
  [classSessions, effectiveRekapMonth],
);

const rekapRows = useMemo(() => {
  const validSessionIds = new Set(rekapFilteredSessions.map((s) => s.id));
  const subjectEntries = rekapEntries.filter((e) => validSessionIds.has(e.sessionId));
  return classStudents.map((stu, idx) => {
    const stuEntries = subjectEntries.filter((e) => e.studentId === stu.id);
    const h = stuEntries.filter((e) => e.status === 'H').length;
    const s = stuEntries.filter((e) => e.status === 'S').length;
    const i = stuEntries.filter((e) => e.status === 'I').length;
    const a = stuEntries.filter((e) => e.status === 'A').length;
    const total = stuEntries.length;
    const pct = total > 0 ? Math.round((h / total) * 100) : 0;
    return { idx: idx + 1, student: stu, h, s, i, a, total, pct };
  });
}, [classStudents, rekapEntries, rekapFilteredSessions]);

const handleExportRekapCsv = () => {
  if (!activeClass) return;
  const safeSubject = activeSubject.replace(/[^a-zA-Z0-9]+/g, '_');
  downloadCsv(
    `Rekap_Absensi_${safeSubject}_${activeClass.name}${effectiveRekapMonth !== 'ALL' ? `_${effectiveRekapMonth}` : ''}.csv`,
    [
      'No',
      'NIS',
      'Nama Siswa',
      'L/P',
      'Mata Pelajaran',
      'Hadir',
      'Sakit',
      'Izin',
      'Alpa',
      'Total Pertemuan',
      'Persentase Hadir (%)',
    ],
    rekapRows.map((r) => [
      r.idx,
      r.student.nis || '-',
      r.student.name,
      r.student.gender,
      activeSubject,
      r.h,
      r.s,
      r.i,
      r.a,
      r.total,
      r.pct,
    ])
  );
};
return {
  loadingRekap,
  rekapMonth,
  setRekapMonth,
  rekapMonths,
  effectiveRekapMonth,
  rekapFilteredSessions,
  rekapRows,
  handleExportRekapCsv,
};
}
