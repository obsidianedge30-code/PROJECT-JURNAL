import { useEffect, useMemo, useState } from 'react';
import { fetchAllAttendanceEntries, fetchAllGrades } from '../../lib/firestoreService';
import type {
  Assessment,
  AttendanceEntry,
  AttendanceSession,
  ClassRoom,
  Student,
  StudentGrade,
  TeachingJournal,
} from '../../types/pai';

interface UseClassAnalyticsDataParams {
  activeSubject: string;
  assessments: Assessment[];
  classes: ClassRoom[];
  journals: TeachingJournal[];
  kktp: number;
  selectedClassId: string;
  sessions: AttendanceSession[];
  students: Student[];
  subjects: string[];
  uid: string;
}

export function useClassAnalyticsData({
  activeSubject,
  assessments,
  classes,
  journals,
  kktp,
  selectedClassId,
  sessions,
  students,
  subjects,
  uid,
}: UseClassAnalyticsDataParams) {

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
}, [uid, sessions, assessments]);

useEffect(() => {
  if (selectedClassId) {
    setActiveClassId(selectedClassId);
  }
}, [selectedClassId]);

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





return {
          activeClassId,
    classAnalyticsList,
                loadingData,
              setActiveClassId,
    setViewScope,
    viewScope,
  };
}
