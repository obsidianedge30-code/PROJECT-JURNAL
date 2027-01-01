import { useEffect, useMemo, useState } from 'react';
import { downloadCsv } from '../lib/csvExport';
import { AllClassesPanel } from './class-analytics/AllClassesPanel';
import { AnalyticsHeader } from './class-analytics/AnalyticsHeader';
import { ClassDetailPanel } from './class-analytics/ClassDetailPanel';
import { GapAlertsPanel } from './class-analytics/GapAlertsPanel';
import { MetricCards } from './class-analytics/MetricCards';
import { SubjectFilterBar } from './class-analytics/SubjectFilterBar';
import { fetchAllAttendanceEntries, fetchAllGrades } from '../lib/firestoreService';
import {
  type Assessment,
  type AttendanceEntry,
  type AttendanceSession,
  type ClassRoom,
  type CurriculumItem,
  type Student,
  type StudentGrade,
  type TeacherProfile,
  type TeachingJournal,
  type WorkspaceTab,
} from '../types/pai';

interface ClassAnalyticsViewProps {
  uid: string;
  profile: TeacherProfile | null;
  subjects: string[];
  classes: ClassRoom[];
  students: Student[];
  sessions: AttendanceSession[];
  assessments: Assessment[];
  journals: TeachingJournal[];
  curriculumItems: CurriculumItem[];
  selectedSubject: string;
  selectedClassId: string;
  onSelectSubject: (subject: string) => void;
  onSelectClass: (classId: string) => void;
  onNavigateTab: (tab: WorkspaceTab, classId?: string, subject?: string) => void;
}

export function ClassAnalyticsView({
  uid,
  profile,
  subjects,
  classes,
  students,
  sessions,
  assessments,
  journals,
  selectedSubject,
  selectedClassId,
  onSelectSubject,
  onSelectClass,
  onNavigateTab,
}: ClassAnalyticsViewProps) {
  const activeSubject = subjects.includes(selectedSubject) ? selectedSubject : subjects[0];
  const kktp = profile?.kktp ?? 75;

  const [viewScope, setViewScope] = useState<'semua' | 'perkelas'>('semua');
  const [activeClassId, setActiveClassId] = useState<string>(selectedClassId || classes[0]?.id || '');
  const [absenceFilter, setAbsenceFilter] = useState<'pantauan' | 'alpa' | 'izin_sakit' | 'semua_absen'>('pantauan');
  const [absenceClassFilter, setAbsenceClassFilter] = useState<string>('ALL');
  const [absenceSearch, setAbsenceSearch] = useState<string>('');

  const [allGrades, setAllGrades] = useState<StudentGrade[]>([]);
  const [allAttendanceEntries, setAllAttendanceEntries] = useState<AttendanceEntry[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoadingData(true);
    Promise.all([fetchAllGrades(uid), fetchAllAttendanceEntries(uid)])
      .then(([gradesData, attendanceData]) => {
        if (!cancelled) {
          if (gradesData) setAllGrades(gradesData);
          if (attendanceData) setAllAttendanceEntries(attendanceData);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingData(false);
      });

    return () => {
      cancelled = true;
    };
  }, [uid, sessions, assessments]);

  useEffect(() => {
    if (selectedClassId) {
      setActiveClassId(selectedClassId);
    }
  }, [selectedClassId]);

  // --- Analisis Per Kelas ---
  const classAnalyticsList = useMemo(() => {
    return classes.map((cls) => {
      // 1. Filter data spesifik kelas dan mapel
      const clsStudents = students
        .filter((s) => s.classId === cls.id)
        .sort((a, b) => a.orderIndex - b.orderIndex || a.name.localeCompare(b.name));

      const clsSessions = sessions
        .filter((s) => s.classId === cls.id && (s.subject || subjects[0]) === activeSubject)
        .sort((a, b) => a.meetingNumber - b.meetingNumber || a.date.localeCompare(b.date));

      const clsAssessments = assessments.filter(
        (a) => a.classId === cls.id && (a.subject || subjects[0]) === activeSubject
      );

      const clsJournals = journals
        .filter((j) => j.classId === cls.id && (j.subject || subjects[0]) === activeSubject)
        .sort((a, b) => b.date.localeCompare(a.date));

      // 2. Progres Pertemuan & Materi
      const meetingCount = clsSessions.length > 0 ? Math.max(...clsSessions.map((s) => s.meetingNumber)) : 0;
      const lastSession = clsSessions[clsSessions.length - 1];
      const latestTopic = lastSession?.topic || (clsJournals[0]?.topic) || '-';
      const nextPlannedTopic = lastSession?.nextTopic || '-';
      const lastDate = lastSession?.date || clsJournals[0]?.date || '-';

      // 3. Statistik Presensi
      let totalPresent = 0;
      let totalSick = 0;
      let totalPermit = 0;
      let totalAbsent = 0;
      clsSessions.forEach((ses) => {
        totalPresent += ses.presentCount || 0;
        totalSick += ses.sickCount || 0;
        totalPermit += ses.permitCount || 0;
        totalAbsent += ses.absentCount || 0;
      });

      const totalPresenceRecords = totalPresent + totalSick + totalPermit + totalAbsent;
      const attendancePct =
        totalPresenceRecords > 0 ? Math.round((totalPresent / totalPresenceRecords) * 100) : 100;

      // Siswa dengan pola ketidakhadiran (Alpa >= 1, atau Izin >= 2, atau Sakit >= 2, atau S+I >= 3)
      const validSessionIds = new Set(clsSessions.map((s) => s.id));
      const studentAttendanceRecords: {
        student: Student;
        h: number;
        s: number;
        i: number;
        a: number;
        total: number;
        missed: number;
        pct: number;
        isFlagged: boolean;
        tier: 'alpa_berulang' | 'ada_alpa' | 'sering_izin_sakit' | 'sesekali' | 'aman';
      }[] = [];

      clsStudents.forEach((stu) => {
        const entries = allAttendanceEntries.filter(
          (e) => e.studentId === stu.id && validSessionIds.has(e.sessionId)
        );
        const h = entries.filter((e) => e.status === 'H').length;
        const s = entries.filter((e) => e.status === 'S').length;
        const i = entries.filter((e) => e.status === 'I').length;
        const a = entries.filter((e) => e.status === 'A').length;
        const total = entries.length;
        const missed = s + i + a;
        const pct = total > 0 ? Math.round((h / total) * 100) : 100;
        const isFlagged = a >= 1 || i >= 2 || s >= 2 || s + i >= 3;
        const tier =
          a >= 2
            ? 'alpa_berulang'
            : a === 1
              ? 'ada_alpa'
              : i >= 2 || s >= 2 || s + i >= 3
                ? 'sering_izin_sakit'
                : missed > 0
                  ? 'sesekali'
                  : 'aman';

        studentAttendanceRecords.push({
          student: stu,
          h,
          s,
          i,
          a,
          total,
          missed,
          pct,
          isFlagged,
          tier,
        });
      });

      const studentAttendanceRisk = studentAttendanceRecords
        .filter((r) => r.isFlagged)
        .sort((x, y) => y.a - x.a || y.i - x.i || y.s - x.s || x.pct - y.pct);

      // 4. Statistik Nilai & Ketuntasan (selaras bobot di GradebookView)
      const assIds = new Set(clsAssessments.map((a) => a.id));
      const clsGrades = allGrades.filter((g) => g.classId === cls.id && assIds.has(g.assessmentId));

      let studentAverageSum = 0;
      let studentsWithGrades = 0;
      const remedialStudents: { student: Student; avg: number }[] = [];
      const masteredStudents: { student: Student; avg: number }[] = [];

      clsStudents.forEach((stu) => {
        let weightedSum = 0;
        let totalWeight = 0;
        let simpleSum = 0;
        let simpleCount = 0;

        clsAssessments.forEach((ass) => {
          const grade = clsGrades.find(
            (g) => g.assessmentId === ass.id && g.studentId === stu.id
          );
          if (!grade || !Number.isFinite(grade.score)) return;
          simpleSum += grade.score;
          simpleCount += 1;
          if (ass.weight > 0) {
            weightedSum += grade.score * ass.weight;
            totalWeight += ass.weight;
          }
        });

        if (simpleCount > 0) {
          const avg =
            totalWeight > 0
              ? Math.round((weightedSum / totalWeight) * 10) / 10
              : Math.round((simpleSum / simpleCount) * 10) / 10;
          studentAverageSum += avg;
          studentsWithGrades += 1;
          if (avg < kktp) {
            remedialStudents.push({ student: stu, avg });
          } else {
            masteredStudents.push({ student: stu, avg });
          }
        }
      });

      const classAverageScore =
        studentsWithGrades > 0 ? Math.round((studentAverageSum / studentsWithGrades) * 10) / 10 : null;
      const masteryPct =
        studentsWithGrades > 0
          ? Math.round((masteredStudents.length / studentsWithGrades) * 100)
          : null;

      return {
        classRoom: cls,
        studentsCount: clsStudents.length,
        meetingCount,
        clsSessions,
        lastDate,
        latestTopic,
        nextPlannedTopic,
        attendancePct,
        totalPresent,
        totalSick,
        totalPermit,
        totalAbsent,
        studentAttendanceRisk,
        studentAttendanceRecords,
        assessmentsCount: clsAssessments.length,
        classAverageScore,
        masteryPct,
        remedialStudents,
        masteredStudents,
        studentsWithGrades,
        clsStudents,
      };
    });
  }, [classes, students, sessions, assessments, journals, activeSubject, subjects, allGrades, allAttendanceEntries, kktp]);

  // Daftar seluruh siswa dengan catatan ketidakhadiran lintas kelas (Alpa, Izin, Sakit)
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

  return (
    <div className="space-y-6">
      {/* Header & Mode Switcher */}
      <AnalyticsHeader
        handleExportCsv={handleExportCsv}
        setViewScope={setViewScope}
        viewScope={viewScope}
      />

      {/* Subject Filter Buttons with Contrast Theme */}
      <SubjectFilterBar
        activeSubject={activeSubject}
        onSelectSubject={onSelectSubject}
        subjects={subjects}
      />

      {/* 4 Quick Key Metric Cards */}
      <MetricCards
        globalMetrics={globalMetrics}
        kktp={kktp}
        parallelGaps={parallelGaps}
      />

      {/* PANEL PERINGATAN KESENJANGAN MATERI (GAP ALERTS) */}
      <GapAlertsPanel
        activeSubject={activeSubject}
        onNavigateTab={onNavigateTab}
        onSelectClass={onSelectClass}
        parallelGaps={parallelGaps}
      />

      {/* MODE 1: SEMUA KELAS (KOMPARASI TABEL SISTEMATIS) */}
      {viewScope === 'semua' && (
        <AllClassesPanel
          absenceClassFilter={absenceClassFilter}
          absenceFilter={absenceFilter}
          absenceSearch={absenceSearch}
          activeSubject={activeSubject}
          classAnalyticsList={classAnalyticsList}
          classGapStatusMap={classGapStatusMap}
          classes={classes}
          crossClassAbsenceRows={crossClassAbsenceRows}
          filteredAbsenceRows={filteredAbsenceRows}
          handleExportAbsenceCsv={handleExportAbsenceCsv}
          loadingData={loadingData}
          onNavigateTab={onNavigateTab}
          onSelectClass={onSelectClass}
          setAbsenceClassFilter={setAbsenceClassFilter}
          setAbsenceFilter={setAbsenceFilter}
          setAbsenceSearch={setAbsenceSearch}
          setActiveClassId={setActiveClassId}
          setViewScope={setViewScope}
        />
      )}

      {/* MODE 2: DETAIL PER KELAS */}
      {viewScope === 'perkelas' && selectedClassData && (
        <ClassDetailPanel
          activeClassId={activeClassId}
          activeSubject={activeSubject}
          classes={classes}
          kktp={kktp}
          onNavigateTab={onNavigateTab}
          onSelectClass={onSelectClass}
          selectedClassData={selectedClassData}
          setActiveClassId={setActiveClassId}
        />
      )}
    </div>
  );
}
