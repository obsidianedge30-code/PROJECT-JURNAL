import type { AssessmentCategory, AttendanceStatus, DayOfWeek, ElementPai } from './base';

export interface TeachingSchedule {
  id: string;
  ownerId: string;
  classId: string;
  className: string;
  subject?: string;
  dayOfWeek: DayOfWeek;
  periodStart: number;
  periodEnd: number;
  timeStart: string;
  timeEnd: string;
  room?: string;
  topicNote?: string;
}

export interface AttendanceSession {
  id: string;
  ownerId: string;
  classId: string;
  className: string;
  subject?: string;
  date: string;
  meetingNumber: number;
  presentCount: number;
  sickCount: number;
  permitCount: number;
  absentCount: number;
  notes?: string;
  topic?: string;
  nextTopic?: string;
}

export interface AttendanceEntry {
  id: string;
  ownerId: string;
  sessionId: string;
  classId: string;
  studentId: string;
  studentName: string;
  status: AttendanceStatus;
  note?: string;
}

export interface Assessment {
  id: string;
  ownerId: string;
  classId: string;
  className: string;
  subject?: string;
  title: string;
  category: AssessmentCategory;
  elementPai: ElementPai;
  date: string;
  maxScore: number;
  weight: number;
}

export interface StudentGrade {
  id: string;
  ownerId: string;
  classId: string;
  assessmentId: string;
  studentId: string;
  score: number;
  note?: string;
}

export interface TeachingJournal {
  id: string;
  ownerId: string;
  classId: string;
  className: string;
  subject?: string;
  date: string;
  periodRange: string;
  elementPai: ElementPai;
  topic: string;
  learningObjective: string;
  activities: string;
  reflection?: string;
  followUp?: string;
  attendanceSummary?: string;
}
