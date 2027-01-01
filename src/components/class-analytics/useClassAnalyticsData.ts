import { useEffect, useMemo, useState } from 'react';
import { fetchAllAttendanceEntries, fetchAllGrades } from '../../lib/firestoreService';
import { buildClassAnalyticsList } from './classAnalyticsCompute';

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

const classAnalyticsList = useMemo(
  () =>
    buildClassAnalyticsList({
      activeSubject,
      allAttendanceEntries,
      allGrades,
      assessments,
      classes,
      journals,
      kktp,
      sessions,
      students,
      subjects,
    }),
  [classes, students, sessions, assessments, journals, activeSubject, subjects, allGrades, allAttendanceEntries, kktp]
);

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
