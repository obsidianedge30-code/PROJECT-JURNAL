import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import {
  fetchAssessments,
  fetchAttendanceSessions,
  fetchClasses,
  fetchCurriculumItems,
  fetchExamAnswerKeys,
  fetchExamGradings,
  fetchJournals,
  fetchKaldikEvents,
  fetchLkpds,
  fetchModulAjars,
  fetchSchedules,
  fetchStudents,
  fetchTeacherProfile,
  fetchTextbooks,
} from '../../lib/firestoreService';
import {
  DEFAULT_SUBJECTS,
  type Assessment,
  type AttendanceSession,
  type ClassRoom,
  type CurriculumItem,
  type ExamAnswerKey,
  type ExamGradingRecord,
  type KaldikEvent,
  type LkpdWorksheet,
  type ModulAjar,
  type Student,
  type TeacherProfile,
  type TeachingJournal,
  type TeachingSchedule,
  type Textbook,
} from '../../types/pai';

export function useWorkspaceData() {

const [authReady, setAuthReady] = useState(false);
const [user, setUser] = useState<User | null>(null);
const [loadingData, setLoadingData] = useState(false);

const [selectedClassId, setSelectedClassId] = useState<string>('');
const [selectedSubject, setSelectedSubject] = useState<string>(DEFAULT_SUBJECTS[0]);

const [profile, setProfile] = useState<TeacherProfile | null>(null);
const [classes, setClasses] = useState<ClassRoom[]>([]);
const [students, setStudents] = useState<Student[]>([]);
const [schedules, setSchedules] = useState<TeachingSchedule[]>([]);
const [sessions, setSessions] = useState<AttendanceSession[]>([]);
const [assessments, setAssessments] = useState<Assessment[]>([]);
const [journals, setJournals] = useState<TeachingJournal[]>([]);
const [curriculumItems, setCurriculumItems] = useState<CurriculumItem[]>([]);
const [textbooks, setTextbooks] = useState<Textbook[]>([]);
const [modulAjars, setModulAjars] = useState<ModulAjar[]>([]);
const [lkpds, setLkpds] = useState<LkpdWorksheet[]>([]);
const [kaldikEvents, setKaldikEvents] = useState<KaldikEvent[]>([]);
const [examGradings, setExamGradings] = useState<ExamGradingRecord[]>([]);
const [examAnswerKeys, setExamAnswerKeys] = useState<ExamAnswerKey[]>([]);

useEffect(() => {
  const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
    setUser(nextUser);
    setAuthReady(true);
  });
  return unsubscribe;
}, []);

const refreshWorkspace = useCallback(async () => {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  setLoadingData(true);
  try {
    const [
      profData,
      clsData,
      stuData,
      schData,
      sesData,
      assData,
      jrnData,
      kurData,
      bkData,
      modulData,
      lkpdData,
      kldData,
      examData,
      keyData,
    ] = await Promise.all([
      fetchTeacherProfile(uid),
      fetchClasses(uid),
      fetchStudents(uid),
      fetchSchedules(uid),
      fetchAttendanceSessions(uid),
      fetchAssessments(uid),
      fetchJournals(uid),
      fetchCurriculumItems(uid),
      fetchTextbooks(uid),
      fetchModulAjars(uid),
      fetchLkpds(uid),
      fetchKaldikEvents(uid),
      fetchExamGradings(uid),
      fetchExamAnswerKeys(uid),
    ]);

    setProfile(profData);
    setClasses(clsData);
    setStudents(stuData);
    setSchedules(schData);
    setSessions(sesData);
    setAssessments(assData);
    setJournals(jrnData);
    setCurriculumItems(kurData);
    setTextbooks(bkData);
    setModulAjars(modulData);
    setLkpds(lkpdData);
    setKaldikEvents(kldData);
    setExamGradings(examData);
    setExamAnswerKeys(keyData);

    const availableSubjects =
      profData?.subjects && profData.subjects.length > 0 ? profData.subjects : DEFAULT_SUBJECTS;
    setSelectedSubject((prev) =>
      prev && availableSubjects.includes(prev) ? prev : availableSubjects[0]
    );

    setSelectedClassId((prev) => {
      if (prev && clsData.some((c) => c.id === prev)) return prev;
      return clsData[0]?.id || '';
    });
  } finally {
    setLoadingData(false);
  }
}, []);

useEffect(() => {
  if (authReady && user) {
    void refreshWorkspace();
  }
}, [authReady, user, refreshWorkspace]);

const handleSignOut = async () => {
  await signOut(auth);
  setProfile(null);
  setClasses([]);
  setStudents([]);
  setSchedules([]);
  setSessions([]);
  setAssessments([]);
  setJournals([]);
  setCurriculumItems([]);
  setTextbooks([]);
  setModulAjars([]);
  setLkpds([]);
  setKaldikEvents([]);
  setExamGradings([]);
  setExamAnswerKeys([]);
};

return {
  authReady,
  user,
  loadingData,
  selectedClassId,
  setSelectedClassId,
  selectedSubject,
  setSelectedSubject,
  profile,
  classes,
  students,
  schedules,
  sessions,
  assessments,
  journals,
  curriculumItems,
  textbooks,
  modulAjars,
  lkpds,
  kaldikEvents,
  examGradings,
  examAnswerKeys,
  refreshWorkspace,
  handleSignOut,
};
}
