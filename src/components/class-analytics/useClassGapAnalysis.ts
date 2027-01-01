import { useMemo } from 'react';
import { downloadCsv } from '../../lib/csvExport';
import type { ClassAnalyticsItem } from './analyticsTypes';
import type { ClassRoom, Student } from '../../types/pai';

interface UseClassGapAnalysisParams {
  activeClassId: string;
  activeSubject: string;
  classAnalyticsList: ClassAnalyticsItem[];
  classes: ClassRoom[];
  students: Student[];
}

export function useClassGapAnalysis({
  activeClassId,
  activeSubject,
  classAnalyticsList,
  classes,
  students,
}: UseClassGapAnalysisParams) {
const parallelGaps = useMemo(() => {
  const gradesSet = ['7', '8', '9'] as const;
  const gapAlerts: {
    gradeLevel: string;
    leaderClass: string;
    leaderMeetings: number;
    leaderTopic: string;
    laggingClass: string;
    laggingClassId: string;
    laggingMeetings: number;
    laggingTopic: string;
    gap: number;
    severity: 'kritis' | 'waspada';
    recommendation: string;
  }[] = [];

  gradesSet.forEach((grd) => {
    const parallelClasses = classAnalyticsList.filter((c) => c.classRoom.gradeLevel === grd);
    if (parallelClasses.length <= 1) return;

    const maxMeetings = Math.max(...parallelClasses.map((c) => c.meetingCount));
    const leader = parallelClasses.find((c) => c.meetingCount === maxMeetings);
    if (!leader || maxMeetings === 0) return;

    parallelClasses.forEach((sub) => {
      if (sub.classRoom.id === leader.classRoom.id) return;
      const gap = maxMeetings - sub.meetingCount;
      if (gap >= 2) {
        const severity = gap >= 3 ? 'kritis' : 'waspada';
        const recommendation =
          gap >= 3
            ? `Tertinggal ${gap} pertemuan. Segera jadwalkan pemadatan materi atau penugasan mandiri terstruktur agar sejalan dengan Kelas ${leader.classRoom.name} sebelum penilaian sumatif.`
            : `Tertinggal ${gap} pertemuan dari Kelas ${leader.classRoom.name}. Pantau kecepatan pembelajaran pada pertemuan minggu ini agar materi tetap selaras.`;

        gapAlerts.push({
          gradeLevel: grd,
          leaderClass: leader.classRoom.name,
          leaderMeetings: maxMeetings,
          leaderTopic: leader.latestTopic,
          laggingClass: sub.classRoom.name,
          laggingClassId: sub.classRoom.id,
          laggingMeetings: sub.meetingCount,
          laggingTopic: sub.latestTopic,
          gap,
          severity,
          recommendation,
        });
      }
    });
  });

  return gapAlerts;
}, [classAnalyticsList]);

// Status kesenjangan untuk masing-masing kelas (untuk ditampilkan di kolom tabel)

const classGapStatusMap = useMemo(() => {
  const map = new Map<string, { status: 'leader' | 'selaras' | 'waspada' | 'kritis' | 'empty'; gap: number; leaderName?: string }>();

  const gradesSet = ['7', '8', '9'] as const;
  gradesSet.forEach((grd) => {
    const parallel = classAnalyticsList.filter((c) => c.classRoom.gradeLevel === grd);
    if (parallel.length === 0) return;
    const maxMeetings = Math.max(...parallel.map((c) => c.meetingCount));
    const leader = parallel.find((c) => c.meetingCount === maxMeetings);

    parallel.forEach((c) => {
      if (c.meetingCount === 0) {
        map.set(c.classRoom.id, { status: 'empty', gap: 0 });
      } else if (c.meetingCount === maxMeetings) {
        map.set(c.classRoom.id, { status: 'leader', gap: 0 });
      } else {
        const diff = maxMeetings - c.meetingCount;
        if (diff >= 3) {
          map.set(c.classRoom.id, { status: 'kritis', gap: diff, leaderName: leader?.classRoom.name });
        } else if (diff === 2) {
          map.set(c.classRoom.id, { status: 'waspada', gap: diff, leaderName: leader?.classRoom.name });
        } else {
          map.set(c.classRoom.id, { status: 'selaras', gap: diff, leaderName: leader?.classRoom.name });
        }
      }
    });
  });

  return map;
}, [classAnalyticsList]);

// Metrik Global (Semua Kelas)

const globalMetrics = useMemo(() => {
  let totalSessionsAll = 0;
  let totalAttendanceWeighted = 0;
  let totalAttendanceCount = 0;
  let totalScoresSum = 0;
  let totalScoresCount = 0;
  let totalRemedialCount = 0;
  let totalAtRiskStudents = 0;

  classAnalyticsList.forEach((c) => {
    totalSessionsAll += c.clsSessions.length;
    if (c.clsSessions.length > 0) {
      totalAttendanceWeighted += c.attendancePct;
      totalAttendanceCount += 1;
    }
    if (c.classAverageScore !== null) {
      totalScoresSum += c.classAverageScore;
      totalScoresCount += 1;
    }
    totalRemedialCount += c.remedialStudents.length;
    totalAtRiskStudents += c.studentAttendanceRisk.length;
  });

  const avgAttendance =
    totalAttendanceCount > 0 ? Math.round(totalAttendanceWeighted / totalAttendanceCount) : 100;
  const avgScore =
    totalScoresCount > 0 ? Math.round((totalScoresSum / totalScoresCount) * 10) / 10 : null;

  return {
    totalClasses: classes.length,
    totalStudents: students.length,
    totalSessionsAll,
    avgAttendance,
    avgScore,
    totalRemedialCount,
    totalAtRiskStudents,
    criticalGapsCount: parallelGaps.filter((g) => g.severity === 'kritis').length,
    warningGapsCount: parallelGaps.filter((g) => g.severity === 'waspada').length,
  };
}, [classAnalyticsList, classes.length, students.length, parallelGaps]);

// Data kelas aktif untuk mode per-kelas

const selectedClassData = useMemo(() => {
  return classAnalyticsList.find((c) => c.classRoom.id === activeClassId) || classAnalyticsList[0];
}, [classAnalyticsList, activeClassId]);

// Ekspor Ringkasan CSV

const handleExportCsv = () => {
  const safeSubject = activeSubject.replace(/[^a-zA-Z0-9]+/g, '_');
  const headers = [
    'No',
    'Kelas',
    'Tingkat',
    'Mata Pelajaran',
    'Jumlah Siswa',
    'Pertemuan Selesai',
    'Materi Terakhir',
    'Rencana Materi Selanjutnya',
    'Tanggal Terakhir',
    'Kehadiran (%)',
    'Rata-rata Nilai',
    'Status Ketuntasan KKTP',
    'Siswa Remedial',
    'Status Kesenjangan Materi',
  ];

  const rows = classAnalyticsList.map((c, idx) => {
    const gapInfo = classGapStatusMap.get(c.classRoom.id);
    let gapText = 'Selaras';
    if (gapInfo?.status === 'kritis') gapText = `TERTINGGAL JAUH (-${gapInfo.gap} Pertemuan dari ${gapInfo.leaderName})`;
    else if (gapInfo?.status === 'waspada') gapText = `Waspada (-${gapInfo.gap} Pertemuan dari ${gapInfo.leaderName})`;
    else if (gapInfo?.status === 'leader') gapText = 'Terdepan / Memimpin';
    else if (gapInfo?.status === 'empty') gapText = 'Belum Ada Pertemuan';

    return [
      idx + 1,
      c.classRoom.name,
      `Kelas ${c.classRoom.gradeLevel}`,
      activeSubject,
      c.studentsCount,
      c.meetingCount,
      c.latestTopic,
      c.nextPlannedTopic,
      c.lastDate,
      `${c.attendancePct}%`,
      c.classAverageScore ?? '-',
      c.masteryPct !== null ? `${c.masteryPct}% Tuntas` : 'Belum Ada Nilai',
      c.remedialStudents.length,
      gapText,
    ];
  });

  downloadCsv(`Analisis_Progres_Kelas_${safeSubject}.csv`, headers, rows);
};
return {
  classGapStatusMap,
  globalMetrics,
  handleExportCsv,
  parallelGaps,
  selectedClassData,
};
}
