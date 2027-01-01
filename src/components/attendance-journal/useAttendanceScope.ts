import { useEffect, useMemo, useState } from 'react';
import { compareCurriculumOrder } from '../../lib/curriculumHelpers';
import { getSubjectTheme } from '../../lib/subjectTheme';
import type { AttendanceSession, ClassRoom, CurriculumItem, Student, Textbook } from '../../types/pai';

export interface UseAttendanceScopeParams {
  subjects: string[];
  selectedSubject: string;
  selectedClassId: string;
  classes: ClassRoom[];
  students: Student[];
  sessions: AttendanceSession[];
  textbooks: Textbook[];
  curriculumItems: CurriculumItem[];
  initialSubView?: 'catat' | 'riwayat' | 'rekap';
}

export function useAttendanceScope(params: UseAttendanceScopeParams) {
  const { subjects, selectedSubject, selectedClassId, classes, students, sessions, textbooks, curriculumItems, initialSubView } = params;
const activeSubject = subjects.includes(selectedSubject) ? selectedSubject : subjects[0];
const subjectTheme = getSubjectTheme(activeSubject, subjects);

const activeClass = useMemo(
  () => classes.find((c) => c.id === selectedClassId) || classes[0] || null,
  [classes, selectedClassId]
);

const classStudents = useMemo(
  () =>
    students
      .filter((s) => s.classId === activeClass?.id)
      .sort((a, b) => a.orderIndex - b.orderIndex || a.name.localeCompare(b.name)),
  [students, activeClass]
);

const classSessions = useMemo(
  () =>
    sessions
      .filter((s) => s.classId === activeClass?.id && (s.subject || subjects[0]) === activeSubject)
      .sort((a, b) => b.meetingNumber - a.meetingNumber || b.date.localeCompare(a.date)),
  [sessions, activeClass, activeSubject, subjects]
);

const textbookById = useMemo(() => {
  const map = new Map<string, Textbook>();
  textbooks.forEach((b) => map.set(b.id, b));
  return map;
}, [textbooks]);

// Naturally sorted chapters strictly scoped to activeClass gradeLevel & activeSubject
const availableChapters = useMemo(() => {
  return curriculumItems
    .filter((c) => {
      const matchSubject = (c.subject || subjects[0]) === activeSubject;
      const matchGrade = activeClass ? c.gradeLevel === activeClass.gradeLevel : true;
      return matchSubject && matchGrade;
    })
    .sort(compareCurriculumOrder);
}, [curriculumItems, activeSubject, subjects, activeClass]);

// Sub-view mode
const [subView, setSubView] = useState<'catat' | 'riwayat' | 'rekap'>(initialSubView || 'catat');

useEffect(() => {
  if (initialSubView) setSubView(initialSubView);
}, [initialSubView]);

  return {
    activeSubject,
    subjectTheme,
    activeClass,
    classStudents,
    classSessions,
    textbookById,
    availableChapters,
    subView,
    setSubView,
  };
}
