import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { downloadCsv } from '../lib/csvExport';
import { fetchAllAttendanceEntries, fetchAllGrades } from '../lib/firestoreService';
import { getSubjectTheme } from '../lib/subjectTheme';
import { formatIndonesianDate } from '../lib/validation';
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
  curriculumItems,
  selectedSubject,
  selectedClassId,
  onSelectSubject,
  onSelectClass,
  onNavigateTab,
}: ClassAnalyticsViewProps) {
  const activeSubject = subjects.includes(selectedSubject) ? selectedSubject : subjects[0];
  const subjectTheme = getSubjectTheme(activeSubject, subjects);
  const kktp = profile?.kktp ?? 75;

  const [viewScope, setViewScope] = useState<'semua' | 'perkelas'>('semua');
  const [activeClassId, setActiveClassId] = useState<string>(selectedClassId || classes[0]?.id || '');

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
  }, [uid, sessions.length, assessments.length]);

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

      // Siswa bermasalah presensi (> 1 Alpa atau > 3 Izin/Sakit)
      const validSessionIds = new Set(clsSessions.map((s) => s.id));
      const studentAttendanceRisk: { student: Student; h: number; s: number; i: number; a: number; pct: number }[] = [];

      clsStudents.forEach((stu) => {
        const entries = allAttendanceEntries.filter(
          (e) => e.studentId === stu.id && validSessionIds.has(e.sessionId)
        );
        const h = entries.filter((e) => e.status === 'H').length;
        const s = entries.filter((e) => e.status === 'S').length;
        const i = entries.filter((e) => e.status === 'I').length;
        const a = entries.filter((e) => e.status === 'A').length;
        const total = entries.length;
        const pct = total > 0 ? Math.round((h / total) * 100) : 100;
        if (a > 0 || s + i >= 3) {
          studentAttendanceRisk.push({ student: stu, h, s, i, a, pct });
        }
      });

      // 4. Statistik Nilai & Ketuntasan
      const assIds = new Set(clsAssessments.map((a) => a.id));
      const clsGrades = allGrades.filter((g) => g.classId === cls.id && assIds.has(g.assessmentId));

      let studentAverageSum = 0;
      let studentsWithGrades = 0;
      const remedialStudents: { student: Student; avg: number }[] = [];
      const masteredStudents: { student: Student; avg: number }[] = [];

      clsStudents.forEach((stu) => {
        const sGrades = clsGrades.filter((g) => g.studentId === stu.id);
        if (sGrades.length > 0) {
          const sum = sGrades.reduce((acc, curr) => acc + curr.score, 0);
          const avg = Math.round((sum / sGrades.length) * 10) / 10;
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

  return (
    <div className="space-y-6">
      {/* Header & Mode Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-emerald-100/70 text-emerald-800 text-xs font-semibold mb-1.5">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Pusat Kendali &amp; Supervisi Pembelajaran</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900">Analisis &amp; Rangkuman Pembelajaran</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Pantau progres materi, deteksi kelas yang tertinggal, serta rangkuman presensi dan ketuntasan nilai secara sistematis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Switcher Semua Kelas vs Per Kelas */}
          <div className="inline-flex p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setViewScope('semua')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                viewScope === 'semua'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua Kelas (Komparasi)
            </button>
            <button
              type="button"
              onClick={() => setViewScope('perkelas')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                viewScope === 'perkelas'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Detail Per Kelas
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            <span>Ekspor Ringkasan (CSV)</span>
          </button>
        </div>
      </div>

      {/* Subject Filter Buttons with Contrast Theme */}
      <div className="flex flex-wrap items-center gap-2">
        {subjects.map((subj) => {
          const theme = getSubjectTheme(subj, subjects);
          const active = subj === activeSubject;
          return (
            <button
              key={subj}
              type="button"
              onClick={() => onSelectSubject(subj)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                active ? theme.activeSegment : theme.inactiveSegment
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-xs shrink-0 ${active ? 'bg-white' : theme.swatchBg}`}
                aria-hidden="true"
              />
              <span>{subj}</span>
            </button>
          );
        })}
      </div>

      {/* 4 Quick Key Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Total Pertemuan Dicatat</span>
            <Clock className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {globalMetrics.totalSessionsAll} <span className="text-xs font-normal text-slate-500">sesi</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Dari {globalMetrics.totalClasses} kelas terdaftar</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Rata-rata Presensi</span>
            <Users className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {globalMetrics.avgAttendance}%
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {globalMetrics.totalAtRiskStudents > 0
              ? `${globalMetrics.totalAtRiskStudents} siswa perlu perhatian khusus`
              : 'Kehadiran seluruh kelas stabil'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Rata-rata Nilai (KKTP {kktp})</span>
            <GraduationCap className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {globalMetrics.avgScore !== null ? globalMetrics.avgScore : '-'}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {globalMetrics.totalRemedialCount > 0
              ? `${globalMetrics.totalRemedialCount} siswa di bawah KKTP`
              : 'Semua siswa dengan nilai tuntas'}
          </p>
        </div>

        <div className={`border rounded-xl p-4 shadow-xs ${
          globalMetrics.criticalGapsCount > 0
            ? 'bg-rose-50 border-rose-300'
            : globalMetrics.warningGapsCount > 0
            ? 'bg-amber-50 border-amber-300'
            : 'bg-emerald-50 border-emerald-300'
        }`}>
          <div className="flex items-center justify-between text-slate-700 mb-1">
            <span className="text-xs font-medium">Status Kesenjangan Materi</span>
            {globalMetrics.criticalGapsCount > 0 ? (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            ) : globalMetrics.warningGapsCount > 0 ? (
              <AlertTriangle className="w-4 h-4 text-amber-600" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            )}
          </div>
          <p className={`text-xl font-bold tabular-nums ${
            globalMetrics.criticalGapsCount > 0
              ? 'text-rose-900'
              : globalMetrics.warningGapsCount > 0
              ? 'text-amber-900'
              : 'text-emerald-900'
          }`}>
            {globalMetrics.criticalGapsCount > 0
              ? `${globalMetrics.criticalGapsCount} Kelas Tertinggal`
              : globalMetrics.warningGapsCount > 0
              ? `${globalMetrics.warningGapsCount} Kelas Waspada`
              : 'Semua Kelas Selaras'}
          </p>
          <p className="text-[11px] text-slate-600 mt-0.5">
            {parallelGaps.length > 0 ? 'Perlu penyesuaian alokasi jadwal' : 'Jadwal & materi berjalan seimbang'}
          </p>
        </div>
      </div>

      {/* PANEL PERINGATAN KESENJANGAN MATERI (GAP ALERTS) */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Pusat Peringatan &amp; Kesenjangan Materi Antar-Kelas Paralel
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Membandingkan kelas sejenjang (Kelas 7, 8, 9)
          </span>
        </div>

        <div className="p-5">
          {parallelGaps.length === 0 ? (
            <div className="flex items-start gap-3.5 p-4 bg-emerald-50/80 border border-emerald-200 rounded-lg text-emerald-900">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold">Progres Selaras! Tidak ada kelas yang tertinggal jauh.</p>
                <p className="text-xs text-emerald-800 mt-0.5 leading-relaxed">
                  Semua kelas paralel pada jenjang yang sama memiliki kecepatan penyampaian materi yang setara (selisih ≤ 1 pertemuan). Pembelajaran {activeSubject} berjalan seimbang di seluruh kelas.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-slate-600 mb-2">
                Terdeteksi perbedaan kecepatan materi antar-kelas paralel pada mata pelajaran <strong>{activeSubject}</strong>. Harap lakukan penyesuaian agar tidak terjadi kesenjangan saat penilaian akhir:
              </p>
              {parallelGaps.map((gapItem, idx) => {
                const isKritis = gapItem.severity === 'kritis';
                return (
                  <div
                    key={idx}
                    className={`p-4 border rounded-xl transition-all ${
                      isKritis
                        ? 'bg-rose-50/90 border-rose-300 text-rose-950'
                        : 'bg-amber-50/90 border-amber-300 text-amber-950'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-black/10">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 text-[11px] font-bold uppercase rounded ${
                          isKritis ? 'bg-rose-600 text-white' : 'bg-amber-600 text-white'
                        }`}>
                          {isKritis ? '⚠️ Peringatan Kritis' : '⚡ Perhatian'}
                        </span>
                        <h4 className="text-sm font-bold">
                          Kelas {gapItem.laggingClass} Tertinggal {gapItem.gap} Pertemuan dari Kelas {gapItem.leaderClass}
                        </h4>
                      </div>
                      <span className="text-xs font-mono font-medium opacity-80">
                        Jenjang: Kelas {gapItem.gradeLevel}
                      </span>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3 py-3 text-xs leading-relaxed">
                      <div className="bg-white/80 p-3 rounded-lg border border-black/5 space-y-1">
                        <div className="font-semibold text-emerald-800 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Kelas Terdepan: {gapItem.leaderClass} (Pertemuan ke-{gapItem.leaderMeetings})</span>
                        </div>
                        <p className="text-slate-700">
                          <strong>Materi Saat Ini:</strong> {gapItem.leaderTopic || 'Belum diisi'}
                        </p>
                      </div>

                      <div className="bg-white/80 p-3 rounded-lg border border-black/5 space-y-1">
                        <div className={`font-semibold flex items-center gap-1.5 ${isKritis ? 'text-rose-800' : 'text-amber-800'}`}>
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>Kelas Tertinggal: {gapItem.laggingClass} (Pertemuan ke-{gapItem.laggingMeetings})</span>
                        </div>
                        <p className="text-slate-700">
                          <strong>Materi Saat Ini:</strong> {gapItem.laggingTopic || 'Belum diisi'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs">
                      <p className="italic text-slate-700">
                        💡 <strong>Saran Solutif:</strong> {gapItem.recommendation}
                      </p>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectClass(gapItem.laggingClassId);
                            onNavigateTab('absensi', gapItem.laggingClassId, activeSubject);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-2xs whitespace-nowrap"
                        >
                          <span>Buka Absensi {gapItem.laggingClass}</span>
                          <ArrowRight className="w-3 h-3 text-slate-500" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectClass(gapItem.laggingClassId);
                            onNavigateTab('jurnal', gapItem.laggingClassId, activeSubject);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 transition-colors shadow-2xs whitespace-nowrap"
                        >
                          <span>Buka Jurnal</span>
                          <ArrowRight className="w-3 h-3 text-white/80" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* MODE 1: SEMUA KELAS (KOMPARASI TABEL SISTEMATIS) */}
      {viewScope === 'semua' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Tabel Komparasi Progres &amp; Capaian Seluruh Kelas ({activeSubject})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Setiap baris merangkum kecepatan materi, presensi, capaian nilai, dan status kesenjangan.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100/70 text-slate-600 font-semibold">
                  <th className="py-3 px-4 w-12 text-center">No</th>
                  <th className="py-3 px-4">Kelas &amp; Jenjang</th>
                  <th className="py-3 px-4 text-center">Siswa</th>
                  <th className="py-3 px-4">Progres Sesi</th>
                  <th className="py-3 px-4">Materi Terakhir</th>
                  <th className="py-3 px-4">Rencana Materi Selanjutnya</th>
                  <th className="py-3 px-4 text-center">Presensi (%)</th>
                  <th className="py-3 px-4 text-center">Rata-rata Nilai</th>
                  <th className="py-3 px-4">Status &amp; Peringatan Kesenjangan</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classAnalyticsList.map((item, idx) => {
                  const gapInfo = classGapStatusMap.get(item.classRoom.id);
                  return (
                    <tr key={item.classRoom.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 text-center font-mono text-slate-400">{idx + 1}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 text-sm">{item.classRoom.name}</div>
                        <span className="text-[11px] text-slate-500 font-medium">
                          Kelas {item.classRoom.gradeLevel} · {item.classRoom.homeroomTeacher || 'Wali kelas -'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-mono tabular-nums font-semibold text-slate-800">
                        {item.studentsCount}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">
                          Pertemuan ke-{item.meetingCount}
                        </div>
                        <span className="text-[11px] text-slate-500">
                          Tgl: {item.lastDate !== '-' ? formatIndonesianDate(item.lastDate) : '-'}
                        </span>
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <p className="font-medium text-slate-900 truncate" title={item.latestTopic}>
                          {item.latestTopic}
                        </p>
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <p className="text-slate-600 truncate" title={item.nextPlannedTopic}>
                          {item.nextPlannedTopic !== '-' ? item.nextPlannedTopic : <span className="text-slate-400 italic">Belum direncanakan</span>}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex px-2 py-0.5 rounded font-mono font-semibold text-xs tabular-nums ${
                          item.attendancePct >= 90
                            ? 'bg-emerald-100 text-emerald-800'
                            : item.attendancePct >= 80
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}>
                          {item.attendancePct}%
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {item.classAverageScore !== null ? (
                          <div className="font-mono font-semibold tabular-nums text-slate-900">
                            {item.classAverageScore}
                            <span className="block text-[10px] font-normal text-slate-500">
                              {item.masteryPct}% tuntas
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Belum dinilai</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {gapInfo?.status === 'kritis' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-md bg-rose-100 text-rose-800 border border-rose-300">
                            <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                            <span>Tertinggal Jauh (-{gapInfo.gap} Pertemuan)</span>
                          </span>
                        ) : gapInfo?.status === 'waspada' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-amber-100 text-amber-800 border border-amber-300">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span>Waspada (-{gapInfo.gap} Pertemuan)</span>
                          </span>
                        ) : gapInfo?.status === 'leader' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-emerald-100 text-emerald-800 border border-emerald-300">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>Terdepan / Memimpin</span>
                          </span>
                        ) : gapInfo?.status === 'selaras' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                            <CheckCircle2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            <span>Selaras (Beda {gapInfo.gap})</span>
                          </span>
                        ) : (
                          <span className="inline-flex px-2 py-1 text-[11px] text-slate-400 italic">
                            Belum Ada Sesi
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveClassId(item.classRoom.id);
                            setViewScope('perkelas');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                        >
                          <span>Rincian</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* MODE 2: DETAIL PER KELAS */}
      {viewScope === 'perkelas' && selectedClassData && (
        <div className="space-y-6">
          {/* Class Selector Bar */}
          <div className="p-4 bg-white border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-600">Pilih Kelas yang Dianalisis:</span>
              <select
                value={activeClassId}
                onChange={(e) => {
                  setActiveClassId(e.target.value);
                  onSelectClass(e.target.value);
                }}
                className="px-3 py-1.5 text-sm font-bold border border-slate-300 rounded-lg bg-white text-slate-900"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    Kelas {c.name} (Tingkat {c.gradeLevel})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigateTab('absensi', activeClassId, activeSubject)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                <Clock className="w-3.5 h-3.5 text-slate-600" />
                <span>Buka Absensi</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('nilai', activeClassId, activeSubject)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                <GraduationCap className="w-3.5 h-3.5 text-slate-600" />
                <span>Buka Nilai</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('jurnal', activeClassId, activeSubject)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Buka Jurnal</span>
              </button>
            </div>
          </div>

          {/* Rincian Status Kelas Terpilih */}
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Kartu 1: Status Progres Materi */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-emerald-700" />
                  <h4 className="text-sm font-bold text-slate-900">Progres Pembelajaran</h4>
                </div>
                <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                  Pertemuan ke-{selectedClassData.meetingCount}
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px] mb-0.5">Materi Terakhir yang Diajarkan:</span>
                  <p className="font-semibold text-slate-900 text-sm leading-snug">
                    {selectedClassData.latestTopic}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px] mb-0.5">Rencana Materi Selanjutnya:</span>
                  <p className="font-semibold text-emerald-800 text-sm leading-snug">
                    {selectedClassData.nextPlannedTopic !== '-' ? selectedClassData.nextPlannedTopic : 'Belum dijadwalkan'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px] mb-0.5">Waktu Pertemuan Terakhir:</span>
                  <p className="font-mono text-slate-700">
                    {selectedClassData.lastDate !== '-' ? formatIndonesianDate(selectedClassData.lastDate) : '-'}
                  </p>
                </div>
              </div>
            </div>

            {/* Kartu 2: Presensi & Siswa Butuh Perhatian */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-sky-700" />
                  <h4 className="text-sm font-bold text-slate-900">Rangkuman Presensi Siswa</h4>
                </div>
                <span className="text-xs font-mono font-bold text-sky-800 bg-sky-50 px-2 py-0.5 rounded">
                  {selectedClassData.attendancePct}% Hadir
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center text-xs py-1">
                <div className="p-2 bg-slate-50 rounded">
                  <span className="text-[10px] text-slate-400 block">Hadir</span>
                  <span className="font-bold text-emerald-700 text-sm">{selectedClassData.totalPresent}</span>
                </div>
                <div className="p-2 bg-slate-50 rounded">
                  <span className="text-[10px] text-slate-400 block">Sakit</span>
                  <span className="font-bold text-amber-700 text-sm">{selectedClassData.totalSick}</span>
                </div>
                <div className="p-2 bg-slate-50 rounded">
                  <span className="text-[10px] text-slate-400 block">Izin</span>
                  <span className="font-bold text-blue-700 text-sm">{selectedClassData.totalPermit}</span>
                </div>
                <div className="p-2 bg-slate-50 rounded">
                  <span className="text-[10px] text-slate-400 block">Alpa</span>
                  <span className="font-bold text-rose-700 text-sm">{selectedClassData.totalAbsent}</span>
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-slate-800 block mb-1">
                  Siswa Perlu Perhatian Absensi ({selectedClassData.studentAttendanceRisk.length}):
                </span>
                {selectedClassData.studentAttendanceRisk.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">Tidak ada siswa dengan catatan alpa atau izin berlebih.</p>
                ) : (
                  <div className="max-h-28 overflow-y-auto divide-y divide-slate-100 text-xs">
                    {selectedClassData.studentAttendanceRisk.map((r, i) => (
                      <div key={i} className="py-1 flex items-center justify-between">
                        <span className="font-medium text-slate-800 truncate">{r.student.name}</span>
                        <span className="font-mono text-[11px] text-rose-700 shrink-0">
                          {r.a > 0 && `${r.a} Alpa `}
                          {r.s + r.i > 0 && `(${r.s}S/${r.i}I)`}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Kartu 3: Nilai & Siswa Butuh Remedial */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-amber-700" />
                  <h4 className="text-sm font-bold text-slate-900">Ketuntasan KKTP ({kktp})</h4>
                </div>
                <span className="text-xs font-mono font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded">
                  {selectedClassData.classAverageScore !== null ? `Rata: ${selectedClassData.classAverageScore}` : 'Belum Dinilai'}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs bg-slate-50 p-2.5 rounded-lg">
                <div>
                  <span className="text-slate-500 block text-[11px]">Siswa Tuntas KKTP:</span>
                  <span className="font-bold text-emerald-800 text-sm">{selectedClassData.masteredStudents.length} siswa</span>
                </div>
                <div className="text-right">
                  <span className="text-slate-500 block text-[11px]">Siswa Butuh Remedial:</span>
                  <span className="font-bold text-rose-800 text-sm">{selectedClassData.remedialStudents.length} siswa</span>
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-slate-800 block mb-1">
                  Daftar Siswa Perlu Remedial (&lt; {kktp}):
                </span>
                {selectedClassData.remedialStudents.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">
                    {selectedClassData.studentsWithGrades > 0
                      ? 'Semua siswa yang dinilai telah mencapai batas KKTP.'
                      : 'Belum ada data nilai asesmen yang dimasukkan.'}
                  </p>
                ) : (
                  <div className="max-h-28 overflow-y-auto divide-y divide-slate-100 text-xs">
                    {selectedClassData.remedialStudents.map((rem, i) => (
                      <div key={i} className="py-1 flex items-center justify-between">
                        <span className="font-medium text-slate-800 truncate">{rem.student.name}</span>
                        <span className="font-mono font-bold text-[11px] text-rose-700">
                          {rem.avg}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Tabel Riwayat Pertemuan Kelas Terpilih */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Kronologi Pertemuan &amp; Materi Kelas {selectedClassData.classRoom.name}
              </h4>
              <span className="text-xs text-slate-500">
                Total {selectedClassData.clsSessions.length} pertemuan tercatat
              </span>
            </div>

            {selectedClassData.clsSessions.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Belum ada pertemuan yang dicatat untuk Kelas {selectedClassData.classRoom.name} pada mapel {activeSubject}.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-100/50 text-slate-600 font-semibold">
                      <th className="py-2.5 px-4 w-24">Pertemuan</th>
                      <th className="py-2.5 px-4 w-32">Tanggal</th>
                      <th className="py-2.5 px-4">Materi Pembelajaran</th>
                      <th className="py-2.5 px-4">Materi Selanjutnya</th>
                      <th className="py-2.5 px-4 text-center">Kehadiran (H/S/I/A)</th>
                      <th className="py-2.5 px-4">Catatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedClassData.clsSessions.map((ses) => (
                      <tr key={ses.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-bold text-slate-900">
                          Ke-{ses.meetingNumber}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-slate-600">
                          {formatIndonesianDate(ses.date)}
                        </td>
                        <td className="py-2.5 px-4 font-medium text-slate-800">
                          {ses.topic || '-'}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600">
                          {ses.nextTopic || '-'}
                        </td>
                        <td className="py-2.5 px-4 text-center font-mono tabular-nums text-slate-700">
                          {ses.presentCount} / {ses.sickCount} / {ses.permitCount} / {ses.absentCount}
                        </td>
                        <td className="py-2.5 px-4 text-slate-500">
                          {ses.notes || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
