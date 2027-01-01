import type { AttendanceSession, ClassRoom, Student } from '../../types/pai';

export interface StudentAttendanceRecord {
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
}

export interface ClassAnalyticsItem {
  classRoom: ClassRoom;
  studentsCount: number;
  meetingCount: number;
  clsSessions: AttendanceSession[];
  lastDate: string;
  latestTopic: string;
  nextPlannedTopic: string;
  attendancePct: number;
  totalPresent: number;
  totalSick: number;
  totalPermit: number;
  totalAbsent: number;
  studentAttendanceRisk: StudentAttendanceRecord[];
  studentAttendanceRecords: StudentAttendanceRecord[];
  assessmentsCount: number;
  classAverageScore: number | null;
  masteryPct: number | null;
  remedialStudents: { student: Student; avg: number }[];
  masteredStudents: { student: Student; avg: number }[];
  studentsWithGrades: number;
  clsStudents: Student[];
}

export interface GlobalMetrics {
  totalClasses: number;
  totalStudents: number;
  totalSessionsAll: number;
  avgAttendance: number;
  avgScore: number | null;
  totalRemedialCount: number;
  totalAtRiskStudents: number;
  criticalGapsCount: number;
  warningGapsCount: number;
}

export interface ParallelGap {
  gradeLevel: string;
  leaderClass: string;
  leaderMeetings: number;
  leaderTopic: string;
  laggingClass: string;
  laggingClassId: string;
  laggingMeetings: number;
  laggingTopic: string;
  gap: number;
  severity: 'waspada' | 'kritis';
  recommendation: string;
}

export interface ClassGapStatus {
  status: 'leader' | 'selaras' | 'waspada' | 'kritis' | 'empty';
  gap: number;
  leaderName?: string;
}

export interface CrossClassAbsenceRow {
  classRoom: ClassRoom;
  student: Student;
  h: number;
  s: number;
  i: number;
  a: number;
  total: number;
  missed: number;
  pct: number;
  isFlagged: boolean;
  tier: StudentAttendanceRecord['tier'];
}
