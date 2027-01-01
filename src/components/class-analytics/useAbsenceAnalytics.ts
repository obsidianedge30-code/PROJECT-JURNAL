import { useMemo, useState } from 'react';
import { downloadCsv } from '../../lib/csvExport';
import type { ClassAnalyticsItem } from './analyticsTypes';

interface UseAbsenceAnalyticsParams {
  activeSubject: string;
  classAnalyticsList: ClassAnalyticsItem[];
}

export function useAbsenceAnalytics({
  activeSubject,
  classAnalyticsList,
}: UseAbsenceAnalyticsParams) {
const [absenceFilter, setAbsenceFilter] = useState<'pantauan' | 'alpa' | 'izin_sakit' | 'semua_absen'>('pantauan');
const [absenceClassFilter, setAbsenceClassFilter] = useState<string>('ALL');
const [absenceSearch, setAbsenceSearch] = useState<string>('');

const crossClassAbsenceRows = useMemo(() => {
  const rows = classAnalyticsList.flatMap((c) =>
    c.studentAttendanceRecords
      .filter((r) => r.missed > 0)
      .map((r) => ({
        ...r,
        classRoom: c.classRoom,
      }))
  );
  return rows.sort(
    (x, y) =>
      y.a - x.a ||
      y.i - x.i ||
      y.s - x.s ||
      y.missed - x.missed ||
      x.pct - y.pct ||
      x.student.name.localeCompare(y.student.name)
  );
}, [classAnalyticsList]);

const filteredAbsenceRows = useMemo(() => {
  const q = absenceSearch.trim().toLowerCase();
  return crossClassAbsenceRows.filter((r) => {
    if (absenceClassFilter !== 'ALL' && r.classRoom.id !== absenceClassFilter) return false;
    if (q && !r.student.name.toLowerCase().includes(q) && !r.classRoom.name.toLowerCase().includes(q)) {
      return false;
    }
    if (absenceFilter === 'pantauan') return r.isFlagged;
    if (absenceFilter === 'alpa') return r.a >= 1;
    if (absenceFilter === 'izin_sakit') return r.i >= 2 || r.s >= 2 || r.s + r.i >= 3;
    return r.missed > 0;
  });
}, [crossClassAbsenceRows, absenceFilter, absenceClassFilter, absenceSearch]);

// --- Analisis Kesenjangan Materi Antar Kelas Paralel (Gap Detection) ---

const handleExportAbsenceCsv = () => {
  const safeSubject = activeSubject.replace(/[^a-zA-Z0-9]+/g, '_');
  const headers = [
    'No',
    'Nama Siswa',
    'Kelas',
    'Hadir',
    'Sakit',
    'Izin',
    'Alpa',
    'Total Tidak Hadir',
    'Total Sesi',
    'Kehadiran (%)',
    'Keterangan',
  ];
  const rows = filteredAbsenceRows.map((r, idx) => {
    const note =
      r.tier === 'alpa_berulang'
        ? 'Alpa Berulang (Prioritas Tindak Lanjut)'
        : r.tier === 'ada_alpa'
          ? 'Terdapat Alpa'
          : r.tier === 'sering_izin_sakit'
            ? 'Sering Izin / Sakit'
            : 'Tidak Hadir Sesekali';
    return [
      idx + 1,
      r.student.name,
      r.classRoom.name,
      r.h,
      r.s,
      r.i,
      r.a,
      r.missed,
      r.total,
      `${r.pct}%`,
      note,
    ];
  });
  downloadCsv(`Siswa_Sering_Tidak_Masuk_${safeSubject}.csv`, headers, rows);
};

return {
  absenceClassFilter,
  absenceFilter,
  absenceSearch,
  crossClassAbsenceRows,
  filteredAbsenceRows,
  handleExportAbsenceCsv,
  setAbsenceClassFilter,
  setAbsenceFilter,
  setAbsenceSearch,
};
}
