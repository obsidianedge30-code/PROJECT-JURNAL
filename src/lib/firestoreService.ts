import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { compareCurriculumOrder } from './curriculumHelpers';
import { clampNum, clampStr, FIELD_LIMITS, generateSafeId, getTodayIsoDate } from './validation';
import {
  DEFAULT_SUBJECTS,
  type Assessment,
  type AttendanceEntry,
  type AttendanceSession,
  type AttendanceStatus,
  type ClassRoom,
  type CurriculumItem,
  type ExamAnswerKey,
  type ExamAnswerKeyItem,
  type ExamGradingRecord,
  type KaldikEvent,
  type LkpdWorksheet,
  type ModulAjar,
  type Student,
  type StudentGrade,
  type TeacherProfile,
  type TeachingJournal,
  type TeachingSchedule,
  type Textbook,
} from '../types/pai';

// --- Teacher Profile ---
export async function fetchTeacherProfile(uid: string): Promise<TeacherProfile | null> {
  const path = `teachers/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'teachers', uid));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<TeacherProfile, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveTeacherProfile(
  uid: string,
  payload: Omit<TeacherProfile, 'id' | 'ownerId'>,
  isExisting: boolean
): Promise<void> {
  const path = `teachers/${uid}`;
  const cleanSubjects = (payload.subjects || DEFAULT_SUBJECTS)
    .map((s) => clampStr(s, FIELD_LIMITS.subject))
    .filter((s) => s.length > 0)
    .slice(0, 10);
  const finalSubjects = cleanSubjects.length > 0 ? cleanSubjects : [...DEFAULT_SUBJECTS];

  try {
    const ref = doc(db, 'teachers', uid);
    if (isExisting) {
      await updateDoc(ref, {
        name: clampStr(payload.name, FIELD_LIMITS.teacherName),
        nip: clampStr(payload.nip || '', FIELD_LIMITS.nip),
        schoolName: clampStr(payload.schoolName, FIELD_LIMITS.schoolName),
        academicYear: clampStr(payload.academicYear, FIELD_LIMITS.academicYear),
        semester: payload.semester,
        kktp: clampNum(payload.kktp, 0, 100),
        subjects: finalSubjects,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        name: clampStr(payload.name, FIELD_LIMITS.teacherName),
        nip: clampStr(payload.nip || '', FIELD_LIMITS.nip),
        schoolName: clampStr(payload.schoolName, FIELD_LIMITS.schoolName),
        academicYear: clampStr(payload.academicYear, FIELD_LIMITS.academicYear),
        semester: payload.semester,
        kktp: clampNum(payload.kktp, 0, 100),
        subjects: finalSubjects,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

// --- Classes ---
export async function fetchClasses(uid: string): Promise<ClassRoom[]> {
  const path = 'classes';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ClassRoom, 'id'>) }))
      .sort((a, b) => a.gradeLevel.localeCompare(b.gradeLevel) || a.name.localeCompare(b.name));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createClassRoom(
  uid: string,
  payload: Omit<ClassRoom, 'id' | 'ownerId' | 'studentCount'>
): Promise<string> {
  const id = generateSafeId('cls');
  const path = `classes/${id}`;
  try {
    await setDoc(doc(db, 'classes', id), {
      ownerId: uid,
      name: clampStr(payload.name, FIELD_LIMITS.className),
      gradeLevel: payload.gradeLevel,
      academicYear: clampStr(payload.academicYear, FIELD_LIMITS.academicYear),
      homeroomTeacher: clampStr(payload.homeroomTeacher || '', FIELD_LIMITS.homeroomTeacher),
      studentCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateClassRoom(
  classId: string,
  payload: Pick<ClassRoom, 'name' | 'gradeLevel' | 'academicYear' | 'homeroomTeacher'>
): Promise<void> {
  const path = `classes/${classId}`;
  try {
    await updateDoc(doc(db, 'classes', classId), {
      name: clampStr(payload.name, FIELD_LIMITS.className),
      gradeLevel: payload.gradeLevel,
      academicYear: clampStr(payload.academicYear, FIELD_LIMITS.academicYear),
      homeroomTeacher: clampStr(payload.homeroomTeacher || '', FIELD_LIMITS.homeroomTeacher),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

async function deleteQueryRefsInBatches(refs: ReturnType<typeof doc>[]): Promise<void> {
  const CHUNK = 400;
  for (let i = 0; i < refs.length; i += CHUNK) {
    const batch = writeBatch(db);
    refs.slice(i, i + CHUNK).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
}

export async function deleteClassRoom(uid: string, classId: string): Promise<void> {
  const path = `classes/${classId}`;
  try {
    const classesSnap = await getDocs(
      query(collection(db, 'classes'), where('ownerId', '==', uid), limit(50))
    );
    const targetExists = classesSnap.docs.some((d) => d.id === classId);

    const childCollections = [
      'grades',
      'attendanceEntries',
      'attendanceSessions',
      'assessments',
      'schedules',
      'journals',
      'students',
      'examGradings',
    ] as const;

    const childSnapshots = await Promise.all(
      childCollections.map((colName) =>
        getDocs(
          query(
            collection(db, colName),
            where('ownerId', '==', uid),
            where('classId', '==', classId),
            limit(2500)
          )
        )
      )
    );

    const refsToDelete = childSnapshots.flatMap((snap) => snap.docs.map((d) => d.ref));
    if (targetExists) {
      refsToDelete.push(doc(db, 'classes', classId));
    }

    if (refsToDelete.length > 0) {
      await deleteQueryRefsInBatches(refsToDelete);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Students ---
export async function fetchStudents(uid: string, classId?: string): Promise<Student[]> {
  const path = 'students';
  try {
    const constraints = [where('ownerId', '==', uid)];
    if (classId) {
      constraints.push(where('classId', '==', classId));
    }
    const q = query(collection(db, path), ...constraints, limit(500));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Student, 'id'>) }))
      .sort((a, b) => a.orderIndex - b.orderIndex || a.name.localeCompare(b.name));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addStudentsBulk(
  uid: string,
  classId: string,
  currentCount: number,
  rows: { name: string; nis?: string; gender: 'L' | 'P' }[]
): Promise<void> {
  if (rows.length === 0) return;
  const path = 'students';
  try {
    const batch = writeBatch(db);
    rows.forEach((row, index) => {
      const id = generateSafeId('stu');
      const ref = doc(db, 'students', id);
      batch.set(ref, {
        ownerId: uid,
        classId,
        nis: clampStr(row.nis || '', FIELD_LIMITS.nis),
        name: clampStr(row.name, FIELD_LIMITS.studentName),
        gender: row.gender,
        orderIndex: clampNum(currentCount + index + 1, 0, 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    batch.update(doc(db, 'classes', classId), {
      studentCount: clampNum(currentCount + rows.length, 0, 100),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateStudent(
  studentId: string,
  payload: Pick<Student, 'nis' | 'name' | 'gender' | 'orderIndex'>
): Promise<void> {
  const path = `students/${studentId}`;
  try {
    await updateDoc(doc(db, 'students', studentId), {
      nis: clampStr(payload.nis || '', FIELD_LIMITS.nis),
      name: clampStr(payload.name, FIELD_LIMITS.studentName),
      gender: payload.gender,
      orderIndex: clampNum(payload.orderIndex, 0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStudent(
  studentId: string,
  classId: string,
  newStudentCount: number
): Promise<void> {
  const path = `students/${studentId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'students', studentId));
    batch.update(doc(db, 'classes', classId), {
      studentCount: clampNum(newStudentCount, 0, 100),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Teaching Schedules ---
export async function fetchSchedules(uid: string): Promise<TeachingSchedule[]> {
  const path = 'schedules';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TeachingSchedule, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveSchedule(
  uid: string,
  payload: Omit<TeachingSchedule, 'id' | 'ownerId'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('sch');
  const path = `schedules/${id}`;
  const subjectVal = clampStr(payload.subject || DEFAULT_SUBJECTS[0], FIELD_LIMITS.subject);
  try {
    if (existingId) {
      await updateDoc(doc(db, 'schedules', id), {
        classId: payload.classId,
        className: clampStr(payload.className, FIELD_LIMITS.className),
        subject: subjectVal,
        dayOfWeek: payload.dayOfWeek,
        periodStart: clampNum(payload.periodStart, 1, 14),
        periodEnd: clampNum(Math.max(payload.periodStart, payload.periodEnd), 1, 14),
        timeStart: clampStr(payload.timeStart, FIELD_LIMITS.timeStr),
        timeEnd: clampStr(payload.timeEnd, FIELD_LIMITS.timeStr),
        room: clampStr(payload.room || '', FIELD_LIMITS.room),
        topicNote: clampStr(payload.topicNote || '', FIELD_LIMITS.topicNote),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'schedules', id), {
        ownerId: uid,
        classId: payload.classId,
        className: clampStr(payload.className, FIELD_LIMITS.className),
        subject: subjectVal,
        dayOfWeek: payload.dayOfWeek,
        periodStart: clampNum(payload.periodStart, 1, 14),
        periodEnd: clampNum(Math.max(payload.periodStart, payload.periodEnd), 1, 14),
        timeStart: clampStr(payload.timeStart, FIELD_LIMITS.timeStr),
        timeEnd: clampStr(payload.timeEnd, FIELD_LIMITS.timeStr),
        room: clampStr(payload.room || '', FIELD_LIMITS.room),
        topicNote: clampStr(payload.topicNote || '', FIELD_LIMITS.topicNote),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteSchedule(scheduleId: string): Promise<void> {
  const path = `schedules/${scheduleId}`;
  try {
    await deleteDoc(doc(db, 'schedules', scheduleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Attendance ---
export async function fetchAttendanceSessions(uid: string): Promise<AttendanceSession[]> {
  const path = 'attendanceSessions';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(500));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<AttendanceSession, 'id'>) }))
      .sort((a, b) => b.date.localeCompare(a.date) || b.meetingNumber - a.meetingNumber);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAttendanceEntries(
  uid: string,
  sessionId: string
): Promise<AttendanceEntry[]> {
  const path = 'attendanceEntries';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      where('sessionId', '==', sessionId),
      limit(150)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AttendanceEntry, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteAttendanceSession(uid: string, sessionId: string): Promise<void> {
  const path = `attendanceSessions/${sessionId}`;
  try {
    const entriesSnap = await getDocs(
      query(
        collection(db, 'attendanceEntries'),
        where('ownerId', '==', uid),
        where('sessionId', '==', sessionId),
        limit(500)
      )
    );
    const refs = entriesSnap.docs.map((d) => d.ref);
    refs.push(doc(db, 'attendanceSessions', sessionId));
    await deleteQueryRefsInBatches(refs);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAllAttendanceEntriesForClass(
  uid: string,
  classId: string
): Promise<AttendanceEntry[]> {
  const path = 'attendanceEntries';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      where('classId', '==', classId),
      limit(3000)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AttendanceEntry, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllAttendanceEntries(uid: string): Promise<AttendanceEntry[]> {
  const path = 'attendanceEntries';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(5000)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AttendanceEntry, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAttendanceSessionAndEntries(
  uid: string,
  sessionData: Omit<AttendanceSession, 'id' | 'ownerId'>,
  entries: {
    studentId: string;
    studentName: string;
    status: AttendanceStatus;
    note?: string;
  }[],
  existingSessionId?: string,
  existingEntryIds: Set<string> = new Set()
): Promise<string> {
  if (!sessionData.classId) {
    throw new Error('ID Kelas wajib diisi dan valid.');
  }
  const sessionId = existingSessionId || generateSafeId('abs');
  const sessionPath = `attendanceSessions/${sessionId}`;

  const subjectVal = clampStr(sessionData.subject || DEFAULT_SUBJECTS[0], FIELD_LIMITS.subject);
  try {
    const sessionRef = doc(db, 'attendanceSessions', sessionId);
    if (existingSessionId) {
      await updateDoc(sessionRef, {
        subject: subjectVal,
        date: sessionData.date,
        meetingNumber: clampNum(sessionData.meetingNumber, 1, 200),
        presentCount: clampNum(sessionData.presentCount, 0, 100),
        sickCount: clampNum(sessionData.sickCount, 0, 100),
        permitCount: clampNum(sessionData.permitCount, 0, 100),
        absentCount: clampNum(sessionData.absentCount, 0, 100),
        notes: clampStr(sessionData.notes || '', FIELD_LIMITS.sessionNotes),
        topic: clampStr(sessionData.topic || '', FIELD_LIMITS.sessionTopic),
        nextTopic: clampStr(sessionData.nextTopic || '', FIELD_LIMITS.sessionNextTopic),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(sessionRef, {
        ownerId: uid,
        classId: sessionData.classId,
        className: clampStr(sessionData.className, FIELD_LIMITS.className),
        subject: subjectVal,
        date: sessionData.date,
        meetingNumber: clampNum(sessionData.meetingNumber, 1, 200),
        presentCount: clampNum(sessionData.presentCount, 0, 100),
        sickCount: clampNum(sessionData.sickCount, 0, 100),
        permitCount: clampNum(sessionData.permitCount, 0, 100),
        absentCount: clampNum(sessionData.absentCount, 0, 100),
        notes: clampStr(sessionData.notes || '', FIELD_LIMITS.sessionNotes),
        topic: clampStr(sessionData.topic || '', FIELD_LIMITS.sessionTopic),
        nextTopic: clampStr(sessionData.nextTopic || '', FIELD_LIMITS.sessionNextTopic),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (entries.length > 0) {
      const CHUNK = 400;
      for (let i = 0; i < entries.length; i += CHUNK) {
        const batch = writeBatch(db);
        entries.slice(i, i + CHUNK).forEach((entry) => {
          const entryId = `${sessionId}_${entry.studentId}`.slice(0, FIELD_LIMITS.id);
          const entryRef = doc(db, 'attendanceEntries', entryId);
          if (existingEntryIds.has(entryId)) {
            batch.update(entryRef, {
              studentName: clampStr(entry.studentName, FIELD_LIMITS.studentName),
              status: entry.status,
              note: clampStr(entry.note || '', FIELD_LIMITS.entryNote),
              updatedAt: serverTimestamp(),
            });
          } else {
            batch.set(entryRef, {
              ownerId: uid,
              sessionId,
              classId: sessionData.classId,
              studentId: entry.studentId,
              studentName: clampStr(entry.studentName, FIELD_LIMITS.studentName),
              status: entry.status,
              note: clampStr(entry.note || '', FIELD_LIMITS.entryNote),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        });
        await batch.commit();
      }
    }

    return sessionId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, sessionPath);
  }
}

// --- Assessments & Grades ---
export async function fetchAssessments(uid: string): Promise<Assessment[]> {
  const path = 'assessments';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(500));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Assessment, 'id'>) }))
      .sort((a, b) => a.date.localeCompare(b.date));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createAssessment(
  uid: string,
  payload: Omit<Assessment, 'id' | 'ownerId'>
): Promise<string> {
  const id = generateSafeId('ass');
  const path = `assessments/${id}`;
  const subjectVal = clampStr(payload.subject || DEFAULT_SUBJECTS[0], FIELD_LIMITS.subject);
  try {
    await setDoc(doc(db, 'assessments', id), {
      ownerId: uid,
      classId: payload.classId,
      className: clampStr(payload.className, FIELD_LIMITS.className),
      subject: subjectVal,
      title: clampStr(payload.title, FIELD_LIMITS.assessmentTitle),
      category: payload.category,
      elementPai: payload.elementPai,
      date: payload.date,
      maxScore: clampNum(payload.maxScore, 1, 100),
      weight: clampNum(payload.weight, 0, 100),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAssessment(uid: string, assessmentId: string): Promise<void> {
  const path = `assessments/${assessmentId}`;
  try {
    const gradesSnap = await getDocs(
      query(
        collection(db, 'grades'),
        where('ownerId', '==', uid),
        where('assessmentId', '==', assessmentId),
        limit(500)
      )
    );
    const refs = gradesSnap.docs.map((d) => d.ref);
    refs.push(doc(db, 'assessments', assessmentId));
    await deleteQueryRefsInBatches(refs);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchGradesForClass(
  uid: string,
  classId: string
): Promise<StudentGrade[]> {
  const path = 'grades';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      where('classId', '==', classId),
      limit(2500)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudentGrade, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllGrades(uid: string): Promise<StudentGrade[]> {
  const path = 'grades';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(5000)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudentGrade, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveStudentGradesBatch(
  uid: string,
  classId: string,
  updates: { assessmentId: string; studentId: string; score: number; note?: string; exists: boolean }[]
): Promise<void> {
  if (updates.length === 0) return;
  const path = 'grades';
  try {
    const CHUNK = 400;
    for (let i = 0; i < updates.length; i += CHUNK) {
      const batch = writeBatch(db);
      updates.slice(i, i + CHUNK).forEach((item) => {
        const gradeId = `${item.assessmentId}_${item.studentId}`.slice(0, FIELD_LIMITS.id);
        const ref = doc(db, 'grades', gradeId);
        if (item.exists) {
          batch.update(ref, {
            score: clampNum(item.score, 0, 100),
            note: clampStr(item.note || '', FIELD_LIMITS.gradeNote),
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(ref, {
            ownerId: uid,
            classId,
            assessmentId: item.assessmentId,
            studentId: item.studentId,
            score: clampNum(item.score, 0, 100),
            note: clampStr(item.note || '', FIELD_LIMITS.gradeNote),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Teaching Journals ---
export async function fetchJournals(uid: string): Promise<TeachingJournal[]> {
  const path = 'journals';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(500));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<TeachingJournal, 'id'>) }))
      .sort((a, b) => b.date.localeCompare(a.date));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveJournal(
  uid: string,
  payload: Omit<TeachingJournal, 'id' | 'ownerId'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('jrn');
  const path = `journals/${id}`;
  const subjectVal = clampStr(payload.subject || DEFAULT_SUBJECTS[0], FIELD_LIMITS.subject);
  try {
    if (existingId) {
      await updateDoc(doc(db, 'journals', id), {
        classId: payload.classId,
        className: clampStr(payload.className, FIELD_LIMITS.className),
        subject: subjectVal,
        date: payload.date,
        periodRange: clampStr(payload.periodRange, FIELD_LIMITS.periodRange),
        elementPai: payload.elementPai,
        topic: clampStr(payload.topic, FIELD_LIMITS.journalTopic),
        learningObjective: clampStr(payload.learningObjective, FIELD_LIMITS.learningObjective),
        activities: clampStr(payload.activities, FIELD_LIMITS.activities),
        reflection: clampStr(payload.reflection || '', FIELD_LIMITS.reflection),
        followUp: clampStr(payload.followUp || '', FIELD_LIMITS.followUp),
        attendanceSummary: clampStr(payload.attendanceSummary || '', FIELD_LIMITS.attendanceSummary),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'journals', id), {
        ownerId: uid,
        classId: payload.classId,
        className: clampStr(payload.className, FIELD_LIMITS.className),
        subject: subjectVal,
        date: payload.date,
        periodRange: clampStr(payload.periodRange, FIELD_LIMITS.periodRange),
        elementPai: payload.elementPai,
        topic: clampStr(payload.topic, FIELD_LIMITS.journalTopic),
        learningObjective: clampStr(payload.learningObjective, FIELD_LIMITS.learningObjective),
        activities: clampStr(payload.activities, FIELD_LIMITS.activities),
        reflection: clampStr(payload.reflection || '', FIELD_LIMITS.reflection),
        followUp: clampStr(payload.followUp || '', FIELD_LIMITS.followUp),
        attendanceSummary: clampStr(payload.attendanceSummary || '', FIELD_LIMITS.attendanceSummary),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function upsertLinkedJournal(
  uid: string,
  linkedJournalId: string,
  payload: Omit<TeachingJournal, 'id' | 'ownerId'>,
  isExisting: boolean
): Promise<string> {
  const id = linkedJournalId.slice(0, FIELD_LIMITS.id);
  const path = `journals/${id}`;
  const subjectVal = clampStr(payload.subject || DEFAULT_SUBJECTS[0], FIELD_LIMITS.subject);
  try {
    if (isExisting) {
      await updateDoc(doc(db, 'journals', id), {
        classId: payload.classId,
        className: clampStr(payload.className, FIELD_LIMITS.className),
        subject: subjectVal,
        date: payload.date,
        periodRange: clampStr(payload.periodRange, FIELD_LIMITS.periodRange),
        elementPai: payload.elementPai,
        topic: clampStr(payload.topic, FIELD_LIMITS.journalTopic),
        learningObjective: clampStr(payload.learningObjective, FIELD_LIMITS.learningObjective),
        activities: clampStr(payload.activities, FIELD_LIMITS.activities),
        reflection: clampStr(payload.reflection || '', FIELD_LIMITS.reflection),
        followUp: clampStr(payload.followUp || '', FIELD_LIMITS.followUp),
        attendanceSummary: clampStr(payload.attendanceSummary || '', FIELD_LIMITS.attendanceSummary),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'journals', id), {
        ownerId: uid,
        classId: payload.classId,
        className: clampStr(payload.className, FIELD_LIMITS.className),
        subject: subjectVal,
        date: payload.date,
        periodRange: clampStr(payload.periodRange, FIELD_LIMITS.periodRange),
        elementPai: payload.elementPai,
        topic: clampStr(payload.topic, FIELD_LIMITS.journalTopic),
        learningObjective: clampStr(payload.learningObjective, FIELD_LIMITS.learningObjective),
        activities: clampStr(payload.activities, FIELD_LIMITS.activities),
        reflection: clampStr(payload.reflection || '', FIELD_LIMITS.reflection),
        followUp: clampStr(payload.followUp || '', FIELD_LIMITS.followUp),
        attendanceSummary: clampStr(payload.attendanceSummary || '', FIELD_LIMITS.attendanceSummary),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteJournal(journalId: string): Promise<void> {
  const path = `journals/${journalId}`;
  try {
    await deleteDoc(doc(db, 'journals', journalId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Kalender Pendidikan (Kaldik) ---
export async function fetchKaldikEvents(uid: string): Promise<KaldikEvent[]> {
  const path = 'kaldikEvents';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(300));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<KaldikEvent, 'id'>) }))
      .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.title.localeCompare(b.title));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveKaldikEvent(
  uid: string,
  payload: Omit<KaldikEvent, 'id' | 'ownerId'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('kld');
  const path = `kaldikEvents/${id}`;
  const startDate = payload.startDate;
  const endDate = payload.endDate >= startDate ? payload.endDate : startDate;

  try {
    if (existingId) {
      await updateDoc(doc(db, 'kaldikEvents', id), {
        academicYear: clampStr(payload.academicYear, FIELD_LIMITS.academicYear),
        semester: payload.semester,
        title: clampStr(payload.title, FIELD_LIMITS.kaldikTitle),
        startDate,
        endDate,
        category: payload.category,
        notes: clampStr(payload.notes || '', FIELD_LIMITS.kaldikNotes),
        sourceFile: clampStr(payload.sourceFile || '', FIELD_LIMITS.kaldikSourceFile),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'kaldikEvents', id), {
        ownerId: uid,
        academicYear: clampStr(payload.academicYear, FIELD_LIMITS.academicYear),
        semester: payload.semester,
        title: clampStr(payload.title, FIELD_LIMITS.kaldikTitle),
        startDate,
        endDate,
        category: payload.category,
        notes: clampStr(payload.notes || '', FIELD_LIMITS.kaldikNotes),
        sourceFile: clampStr(payload.sourceFile || '', FIELD_LIMITS.kaldikSourceFile),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveKaldikEventsBulk(
  uid: string,
  items: Omit<KaldikEvent, 'id' | 'ownerId'>[],
  replaceAcademicYear?: string
): Promise<void> {
  const path = 'kaldikEvents';
  try {
    if (replaceAcademicYear) {
      const existingSnap = await getDocs(
        query(
          collection(db, path),
          where('ownerId', '==', uid),
          where('academicYear', '==', replaceAcademicYear),
          limit(300)
        )
      );
      if (!existingSnap.empty) {
        await deleteQueryRefsInBatches(existingSnap.docs.map((d) => d.ref));
      }
    }

    const CHUNK = 400;
    const capped = items.slice(0, 250);
    for (let i = 0; i < capped.length; i += CHUNK) {
      const batch = writeBatch(db);
      capped.slice(i, i + CHUNK).forEach((item) => {
        const id = generateSafeId('kld');
        const startDate = item.startDate;
        const endDate = item.endDate >= startDate ? item.endDate : startDate;
        batch.set(doc(db, path, id), {
          ownerId: uid,
          academicYear: clampStr(item.academicYear, FIELD_LIMITS.academicYear),
          semester: item.semester,
          title: clampStr(item.title, FIELD_LIMITS.kaldikTitle),
          startDate,
          endDate,
          category: item.category,
          notes: clampStr(item.notes || '', FIELD_LIMITS.kaldikNotes),
          sourceFile: clampStr(item.sourceFile || '', FIELD_LIMITS.kaldikSourceFile),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteKaldikEvent(eventId: string): Promise<void> {
  const path = `kaldikEvents/${eventId}`;
  try {
    await deleteDoc(doc(db, 'kaldikEvents', eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteKaldikEventsByYear(
  uid: string,
  academicYear: string
): Promise<void> {
  const path = 'kaldikEvents';
  try {
    const snap = await getDocs(
      query(
        collection(db, path),
        where('ownerId', '==', uid),
        where('academicYear', '==', academicYear),
        limit(300)
      )
    );
    if (!snap.empty) {
      await deleteQueryRefsInBatches(snap.docs.map((d) => d.ref));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Bank Materi, KD & IPK ---
export async function fetchCurriculumItems(uid: string): Promise<CurriculumItem[]> {
  const path = 'curriculumItems';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(250));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<CurriculumItem, 'id'>) }))
      .sort(compareCurriculumOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCurriculumItem(
  uid: string,
  payload: Omit<CurriculumItem, 'id' | 'ownerId'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('kur');
  const path = `curriculumItems/${id}`;
  const subjectVal = clampStr(payload.subject || DEFAULT_SUBJECTS[0], FIELD_LIMITS.subject);
  const allocationJp = Math.round(clampNum(payload.allocationJp, 1, 60));

  try {
    if (existingId) {
      await updateDoc(doc(db, 'curriculumItems', id), {
        subject: subjectVal,
        gradeLevel: payload.gradeLevel,
        semester: payload.semester,
        elementPai: payload.elementPai,
        kdCode: clampStr(payload.kdCode || '', FIELD_LIMITS.kdCode),
        topicTitle: clampStr(payload.topicTitle, FIELD_LIMITS.topicTitle),
        competencyBasic: clampStr(payload.competencyBasic, FIELD_LIMITS.competencyBasic),
        indicators: clampStr(payload.indicators, FIELD_LIMITS.indicators),
        subMaterials: clampStr(payload.subMaterials || '', FIELD_LIMITS.subMaterials),
        allocationJp,
        bookId: clampStr(payload.bookId || '', FIELD_LIMITS.id),
        pageRange: clampStr(payload.pageRange || '', FIELD_LIMITS.pageRange),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'curriculumItems', id), {
        ownerId: uid,
        subject: subjectVal,
        gradeLevel: payload.gradeLevel,
        semester: payload.semester,
        elementPai: payload.elementPai,
        kdCode: clampStr(payload.kdCode || '', FIELD_LIMITS.kdCode),
        topicTitle: clampStr(payload.topicTitle, FIELD_LIMITS.topicTitle),
        competencyBasic: clampStr(payload.competencyBasic, FIELD_LIMITS.competencyBasic),
        indicators: clampStr(payload.indicators, FIELD_LIMITS.indicators),
        subMaterials: clampStr(payload.subMaterials || '', FIELD_LIMITS.subMaterials),
        allocationJp,
        bookId: clampStr(payload.bookId || '', FIELD_LIMITS.id),
        pageRange: clampStr(payload.pageRange || '', FIELD_LIMITS.pageRange),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveCurriculumItemsBulk(
  uid: string,
  items: Omit<CurriculumItem, 'id' | 'ownerId'>[]
): Promise<string[]> {
  if (items.length === 0) return [];
  const path = 'curriculumItems';
  const createdIds: string[] = [];
  try {
    const CHUNK = 50;
    const capped = items.slice(0, 100);
    for (let i = 0; i < capped.length; i += CHUNK) {
      const batch = writeBatch(db);
      capped.slice(i, i + CHUNK).forEach((item) => {
        const id = generateSafeId('kur');
        createdIds.push(id);
        batch.set(doc(db, path, id), {
          ownerId: uid,
          subject: clampStr(item.subject || DEFAULT_SUBJECTS[0], FIELD_LIMITS.subject),
          gradeLevel: item.gradeLevel,
          semester: item.semester,
          elementPai: item.elementPai,
          kdCode: clampStr(item.kdCode || '', FIELD_LIMITS.kdCode),
          topicTitle: clampStr(item.topicTitle, FIELD_LIMITS.topicTitle),
          competencyBasic: clampStr(item.competencyBasic, FIELD_LIMITS.competencyBasic),
          indicators: clampStr(item.indicators, FIELD_LIMITS.indicators),
          subMaterials: clampStr(item.subMaterials || '', FIELD_LIMITS.subMaterials),
          allocationJp: Math.round(clampNum(item.allocationJp, 1, 60)),
          bookId: clampStr(item.bookId || '', FIELD_LIMITS.id),
          pageRange: clampStr(item.pageRange || '', FIELD_LIMITS.pageRange),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
    return createdIds;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCurriculumItem(itemId: string): Promise<void> {
  const path = `curriculumItems/${itemId}`;
  try {
    await deleteDoc(doc(db, 'curriculumItems', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Buku Ajar PDF ---
export async function fetchTextbooks(uid: string): Promise<Textbook[]> {
  const path = 'textbooks';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Textbook, 'id'>) }))
      .sort(
        (a, b) =>
          a.gradeLevel.localeCompare(b.gradeLevel) ||
          a.subject.localeCompare(b.subject) ||
          a.title.localeCompare(b.title)
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveTextbook(
  uid: string,
  bookId: string,
  payload: Omit<Textbook, 'id' | 'ownerId'>
): Promise<void> {
  const path = `textbooks/${bookId}`;
  try {
    await setDoc(doc(db, 'textbooks', bookId), {
      ownerId: uid,
      title: clampStr(payload.title, FIELD_LIMITS.bookTitle),
      fileName: clampStr(payload.fileName, FIELD_LIMITS.kaldikSourceFile),
      subject: clampStr(payload.subject || DEFAULT_SUBJECTS[0], FIELD_LIMITS.subject),
      gradeLevel: payload.gradeLevel,
      authorOrPublisher: clampStr(payload.authorOrPublisher || '', FIELD_LIMITS.bookAuthor),
      summary: clampStr(payload.summary || '', FIELD_LIMITS.bookSummary),
      chapterCount: Math.round(clampNum(payload.chapterCount, 0, 100)),
      fileSizeBytes: Math.round(clampNum(payload.fileSizeBytes, 1, 50000000)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTextbookAndChapters(uid: string, bookId: string): Promise<void> {
  const path = `textbooks/${bookId}`;
  try {
    const [chaptersSnap, lkpdsSnap, modulsSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'curriculumItems'),
          where('ownerId', '==', uid),
          where('bookId', '==', bookId),
          limit(250)
        )
      ),
      getDocs(
        query(
          collection(db, 'lkpds'),
          where('ownerId', '==', uid),
          where('bookId', '==', bookId),
          limit(250)
        )
      ),
      getDocs(
        query(
          collection(db, 'modulAjars'),
          where('ownerId', '==', uid),
          where('bookId', '==', bookId),
          limit(250)
        )
      ),
    ]);
    const refs = [
      ...chaptersSnap.docs.map((d) => d.ref),
      ...lkpdsSnap.docs.map((d) => d.ref),
      ...modulsSnap.docs.map((d) => d.ref),
      doc(db, 'textbooks', bookId),
    ];
    await deleteQueryRefsInBatches(refs);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- LKPD (Lembar Kerja Peserta Didik) ---
export async function fetchLkpds(uid: string): Promise<LkpdWorksheet[]> {
  const path = 'lkpds';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(300));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<LkpdWorksheet, 'id'>) }))
      .sort(
        (a, b) =>
          a.gradeLevel.localeCompare(b.gradeLevel) ||
          a.semester.localeCompare(b.semester) ||
          a.subject.localeCompare(b.subject) ||
          (a.kdCode || '').localeCompare(b.kdCode || '', 'id', { numeric: true, sensitivity: 'base' }) ||
          a.lkpdTitle.localeCompare(b.lkpdTitle, 'id', { numeric: true, sensitivity: 'base' })
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function buildSanitizedLkpdPayload(
  uid: string,
  payload: Omit<LkpdWorksheet, 'id' | 'ownerId'>
) {
  const topicFallback = clampStr(payload.topicTitle || 'Materi Pembelajaran', FIELD_LIMITS.topicTitle) || 'Materi Pembelajaran';
  const kdDescFallback =
    clampStr(payload.competencyBasic, FIELD_LIMITS.competencyBasic) ||
    `Memahami dan menerapkan materi ${topicFallback}.`;
  const indicatorsFallback =
    clampStr(payload.indicators, FIELD_LIMITS.indicators) ||
    `1. Memahami pokok bahasan ${topicFallback}.`;
  const objectivesFallback =
    clampStr(payload.learningObjectives, FIELD_LIMITS.lkpdObjectives) ||
    `Peserta didik mampu memahami dan mempraktikkan materi ${topicFallback}.`;
  const stepsFallback =
    clampStr(payload.workSteps, FIELD_LIMITS.lkpdSteps) ||
    '1. Bacalah tujuan pembelajaran dan materi pokok dengan cermat.\n2. Diskusikan dan kerjakan tugas pada LKPD secara mandiri atau berkelompok.\n3. Kumpulkan hasil pekerjaan kepada guru.';
  const activitiesFallback =
    clampStr(payload.activitiesAndQuestions, FIELD_LIMITS.lkpdActivities) ||
    `Aktivitas: Jawablah pertanyaan pemahaman mengenai ${topicFallback}.`;
  const rubricFallback =
    clampStr(payload.assessmentRubric, FIELD_LIMITS.lkpdRubric) ||
    'Penilaian meliputi ketepatan jawaban (50%), kelengkapan uraian (30%), dan kerapian/sikap kerja (20%).';

  return {
    ownerId: uid,
    subject: clampStr(payload.subject || DEFAULT_SUBJECTS[0], FIELD_LIMITS.subject),
    gradeLevel: payload.gradeLevel,
    semester: payload.semester,
    elementPai: payload.elementPai,
    kdCode: clampStr(payload.kdCode || '', FIELD_LIMITS.kdCode),
    topicTitle: topicFallback,
    lkpdTitle:
      clampStr(payload.lkpdTitle || `LKPD: ${topicFallback}`, FIELD_LIMITS.lkpdTitle) ||
      `LKPD: ${topicFallback}`,
    competencyBasic: kdDescFallback,
    indicators: indicatorsFallback,
    learningObjectives: objectivesFallback,
    toolsAndMaterials: clampStr(payload.toolsAndMaterials || '', FIELD_LIMITS.lkpdTools),
    workSteps: stepsFallback,
    activitiesAndQuestions: activitiesFallback,
    assessmentRubric: rubricFallback,
    estimatedMinutes: Math.round(clampNum(payload.estimatedMinutes || 60, 10, 240)),
    bookId: clampStr(payload.bookId || '', FIELD_LIMITS.id),
    curriculumItemId: clampStr(payload.curriculumItemId || '', FIELD_LIMITS.id),
    pageRange: clampStr(payload.pageRange || '', FIELD_LIMITS.pageRange),
  };
}

export async function saveLkpd(
  uid: string,
  payload: Omit<LkpdWorksheet, 'id' | 'ownerId'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('lkpd');
  const path = `lkpds/${id}`;
  const clean = buildSanitizedLkpdPayload(uid, payload);

  try {
    if (existingId) {
      await updateDoc(doc(db, 'lkpds', id), {
        subject: clean.subject,
        gradeLevel: clean.gradeLevel,
        semester: clean.semester,
        elementPai: clean.elementPai,
        kdCode: clean.kdCode,
        topicTitle: clean.topicTitle,
        lkpdTitle: clean.lkpdTitle,
        competencyBasic: clean.competencyBasic,
        indicators: clean.indicators,
        learningObjectives: clean.learningObjectives,
        toolsAndMaterials: clean.toolsAndMaterials,
        workSteps: clean.workSteps,
        activitiesAndQuestions: clean.activitiesAndQuestions,
        assessmentRubric: clean.assessmentRubric,
        estimatedMinutes: clean.estimatedMinutes,
        bookId: clean.bookId,
        curriculumItemId: clean.curriculumItemId,
        pageRange: clean.pageRange,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'lkpds', id), {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveLkpdsBulk(
  uid: string,
  items: Omit<LkpdWorksheet, 'id' | 'ownerId'>[]
): Promise<string[]> {
  if (items.length === 0) return [];
  const path = 'lkpds';
  const createdIds: string[] = [];
  try {
    const CHUNK = 40;
    const capped = items.slice(0, 100);
    for (let i = 0; i < capped.length; i += CHUNK) {
      const batch = writeBatch(db);
      capped.slice(i, i + CHUNK).forEach((item) => {
        const id = generateSafeId('lkpd');
        createdIds.push(id);
        const clean = buildSanitizedLkpdPayload(uid, item);
        batch.set(doc(db, path, id), {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
    return createdIds;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteLkpd(lkpdId: string): Promise<void> {
  const path = `lkpds/${lkpdId}`;
  try {
    await deleteDoc(doc(db, 'lkpds', lkpdId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Modul Ajar (Kurikulum Merdeka Fase D) ---
export async function fetchModulAjars(uid: string): Promise<ModulAjar[]> {
  const path = 'modulAjars';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(300));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ModulAjar, 'id'>) }))
      .sort(
        (a, b) =>
          a.gradeLevel.localeCompare(b.gradeLevel) ||
          a.semester.localeCompare(b.semester) ||
          a.subject.localeCompare(b.subject) ||
          (a.kdCode || '').localeCompare(b.kdCode || '', 'id', { numeric: true, sensitivity: 'base' }) ||
          a.moduleTitle.localeCompare(b.moduleTitle, 'id', { numeric: true, sensitivity: 'base' })
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function buildSanitizedModulAjarPayload(
  uid: string,
  payload: Omit<ModulAjar, 'id' | 'ownerId'>
) {
  const topicFallback =
    clampStr(payload.topicTitle || 'Materi Pembelajaran', FIELD_LIMITS.topicTitle) ||
    'Materi Pembelajaran';
  const gradeLabel = payload.gradeLevel === '7' ? 'VII' : payload.gradeLevel === '8' ? 'VIII' : 'IX';
  const allocationJp = Math.round(clampNum(payload.allocationJp || 3, 1, 60));
  const meetingCount = Math.round(clampNum(payload.meetingCount || Math.max(1, Math.round(allocationJp / 2)), 1, 30));

  return {
    ownerId: uid,
    subject: clampStr(payload.subject || DEFAULT_SUBJECTS[0], FIELD_LIMITS.subject),
    gradeLevel: payload.gradeLevel,
    semester: payload.semester,
    elementPai: payload.elementPai,
    kdCode: clampStr(payload.kdCode || '', FIELD_LIMITS.kdCode),
    topicTitle: topicFallback,
    moduleTitle:
      clampStr(payload.moduleTitle || `Modul Ajar: ${topicFallback}`, FIELD_LIMITS.modulTitle) ||
      `Modul Ajar: ${topicFallback}`,
    phase: clampStr(payload.phase || `Fase D (Kelas ${gradeLabel})`, FIELD_LIMITS.modulPhase) || `Fase D (Kelas ${gradeLabel})`,
    allocationJp,
    meetingCount,
    kompetensiAwal:
      clampStr(payload.kompetensiAwal, FIELD_LIMITS.modulKompetensiAwal) ||
      `Peserta didik telah memiliki pemahaman dasar terkait pokok bahasan ${topicFallback}.`,
    profilPelajar:
      clampStr(payload.profilPelajar, FIELD_LIMITS.modulProfilPelajar) ||
      'Beriman, bertakwa kepada Tuhan Yang Maha Esa dan berakhlak mulia; Bernalar kritis; Gotong royong; Mandiri.',
    saranaPrasarana:
      clampStr(payload.saranaPrasarana, FIELD_LIMITS.modulSaranaPrasarana) ||
      'Buku Siswa & Buku Guru, Al-Qur’an/Mushaf, Papan Tulis, LCD Proyektor, LKPD.',
    targetPesertaDidik:
      clampStr(payload.targetPesertaDidik, FIELD_LIMITS.modulTargetPesertaDidik) ||
      'Peserta didik reguler / tipikal SMP.',
    modelPembelajaran:
      clampStr(payload.modelPembelajaran, FIELD_LIMITS.modulModelPembelajaran) ||
      'Discovery Learning / Cooperative Learning (Tatap Muka)',
    capaianPembelajaran:
      clampStr(payload.capaianPembelajaran, FIELD_LIMITS.modulCapaianPembelajaran) ||
      `Peserta didik memahami dan menerapkan konsep ${topicFallback} dalam kehidupan sehari-hari.`,
    tujuanPembelajaran:
      clampStr(payload.tujuanPembelajaran, FIELD_LIMITS.modulTujuanPembelajaran) ||
      `1. Menjelaskan konsep utama ${topicFallback}.\n2. Menerapkan nilai-nilai pembelajaran dalam sikap sehari-hari.`,
    pemahamanBermakna:
      clampStr(payload.pemahamanBermakna, FIELD_LIMITS.modulPemahamanBermakna) ||
      `Memahami ${topicFallback} membentuk karakter religius dan berakhlak mulia dalam kehidupan bermasyarakat.`,
    pertanyaanPemantik:
      clampStr(payload.pertanyaanPemantik, FIELD_LIMITS.modulPertanyaanPemantik) ||
      `1. Mengapa penting mempelajari ${topicFallback}?\n2. Bagaimana wujud penerapannya dalam kehidupan sehari-hari?`,
    kegiatanPembelajaran:
      clampStr(payload.kegiatanPembelajaran, FIELD_LIMITS.modulKegiatanPembelajaran) ||
      `Pendahuluan: Doa, apersepsi, penyampaian tujuan.\nKegiatan Inti: Eksplorasi materi ${topicFallback}, diskusi kelompok, presentasi.\nPenutup: Refleksi, kesimpulan, dan doa penutup.`,
    asesmen:
      clampStr(payload.asesmen, FIELD_LIMITS.modulAsesmen) ||
      'Asesmen Diagnostik (tanya jawab awal), Asesmen Formatif (observasi diskusi & LKPD), dan Asesmen Sumatif (tes tulis/praktik akhir bab).',
    pengayaanRemedial:
      clampStr(payload.pengayaanRemedial, FIELD_LIMITS.modulPengayaanRemedial) ||
      'Pengayaan: Studi kasus dan pendalaman dalil. Remedial: Bimbingan ulang dan latihan terarah bagi siswa di bawah KKTP.',
    refleksi:
      clampStr(payload.refleksi, FIELD_LIMITS.modulRefleksi) ||
      'Refleksi Guru: Evaluasi ketercapaian tujuan dan keaktifan siswa.\nRefleksi Siswa: Menuliskan hal bermakna yang dipelajari hari ini.',
    bahanBacaan:
      clampStr(payload.bahanBacaan, FIELD_LIMITS.modulBahanBacaan) ||
      `Bahan Bacaan Guru dan Peserta Didik: Buku Ajar ${payload.subject || DEFAULT_SUBJECTS[0]} Kelas ${gradeLabel}${payload.pageRange ? ` (${payload.pageRange})` : ''}.`,
    glosarium:
      clampStr(payload.glosarium, FIELD_LIMITS.modulGlosarium) ||
      `${topicFallback}: Pokok bahasan utama pada modul pembelajaran ini.`,
    daftarPustaka:
      clampStr(payload.daftarPustaka, FIELD_LIMITS.modulDaftarPustaka) ||
      `Kementerian Pendidikan, Kebudayaan, Riset, dan Teknologi. Buku Panduan Guru dan Siswa ${payload.subject || DEFAULT_SUBJECTS[0]} SMP Kelas ${gradeLabel}.`,
    bookId: clampStr(payload.bookId || '', FIELD_LIMITS.id),
    curriculumItemId: clampStr(payload.curriculumItemId || '', FIELD_LIMITS.id),
    pageRange: clampStr(payload.pageRange || '', FIELD_LIMITS.pageRange),
  };
}

export async function saveModulAjar(
  uid: string,
  payload: Omit<ModulAjar, 'id' | 'ownerId'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('mod');
  const path = `modulAjars/${id}`;
  const clean = buildSanitizedModulAjarPayload(uid, payload);

  try {
    if (existingId) {
      await updateDoc(doc(db, 'modulAjars', id), {
        subject: clean.subject,
        gradeLevel: clean.gradeLevel,
        semester: clean.semester,
        elementPai: clean.elementPai,
        kdCode: clean.kdCode,
        topicTitle: clean.topicTitle,
        moduleTitle: clean.moduleTitle,
        phase: clean.phase,
        allocationJp: clean.allocationJp,
        meetingCount: clean.meetingCount,
        kompetensiAwal: clean.kompetensiAwal,
        profilPelajar: clean.profilPelajar,
        saranaPrasarana: clean.saranaPrasarana,
        targetPesertaDidik: clean.targetPesertaDidik,
        modelPembelajaran: clean.modelPembelajaran,
        capaianPembelajaran: clean.capaianPembelajaran,
        tujuanPembelajaran: clean.tujuanPembelajaran,
        pemahamanBermakna: clean.pemahamanBermakna,
        pertanyaanPemantik: clean.pertanyaanPemantik,
        kegiatanPembelajaran: clean.kegiatanPembelajaran,
        asesmen: clean.asesmen,
        pengayaanRemedial: clean.pengayaanRemedial,
        refleksi: clean.refleksi,
        bahanBacaan: clean.bahanBacaan,
        glosarium: clean.glosarium,
        daftarPustaka: clean.daftarPustaka,
        bookId: clean.bookId,
        curriculumItemId: clean.curriculumItemId,
        pageRange: clean.pageRange,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'modulAjars', id), {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveModulAjarsBulk(
  uid: string,
  items: Omit<ModulAjar, 'id' | 'ownerId'>[]
): Promise<string[]> {
  if (items.length === 0) return [];
  const path = 'modulAjars';
  const createdIds: string[] = [];
  try {
    const CHUNK = 30;
    const capped = items.slice(0, 100);
    for (let i = 0; i < capped.length; i += CHUNK) {
      const batch = writeBatch(db);
      capped.slice(i, i + CHUNK).forEach((item) => {
        const id = generateSafeId('mod');
        createdIds.push(id);
        const clean = buildSanitizedModulAjarPayload(uid, item);
        batch.set(doc(db, path, id), {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
    return createdIds;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteModulAjar(modulId: string): Promise<void> {
  const path = `modulAjars/${modulId}`;
  try {
    await deleteDoc(doc(db, 'modulAjars', modulId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Exam Gradings (Periksa Ulangan Foto) ---
export async function fetchExamGradings(uid: string): Promise<ExamGradingRecord[]> {
  const path = 'examGradings';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(300));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ExamGradingRecord, 'id'>) }))
      .sort((a, b) => b.date.localeCompare(a.date) || a.studentName.localeCompare(b.studentName));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveExamGrading(
  uid: string,
  payload: Omit<ExamGradingRecord, 'id' | 'ownerId'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('exm');
  const path = `examGradings/${id}`;

  const clean = {
    ownerId: uid,
    examTitle: clampStr(payload.examTitle || 'Ulangan Harian', FIELD_LIMITS.examTitle) || 'Ulangan Harian',
    subject: clampStr(payload.subject || DEFAULT_SUBJECTS[0], FIELD_LIMITS.subject) || DEFAULT_SUBJECTS[0],
    classId: clampStr(payload.classId || '', FIELD_LIMITS.id),
    className: clampStr(payload.className || '', FIELD_LIMITS.className),
    studentId: clampStr(payload.studentId || '', FIELD_LIMITS.id),
    studentName: clampStr(payload.studentName || 'Siswa', FIELD_LIMITS.studentName) || 'Siswa',
    date: payload.date || getTodayIsoDate(),
    kkm: clampNum(payload.kkm, 0, 100),
    scoringMode: payload.scoringMode === 'auto_100' ? 'auto_100' : 'per_question',
    pointsPerCorrect: clampNum(payload.pointsPerCorrect, 0.1, 100),
    totalQuestions: Math.round(clampNum(payload.totalQuestions, 1, 200)),
    correctCount: Math.round(clampNum(payload.correctCount, 0, 200)),
    wrongCount: Math.round(clampNum(payload.wrongCount, 0, 200)),
    blankCount: Math.round(clampNum(payload.blankCount, 0, 200)),
    score: clampNum(payload.score, 0, 100),
    passedKkm: Boolean(payload.passedKkm),
    answerKey: clampStr(payload.answerKey || '', FIELD_LIMITS.examAnswerKey),
    summaryNote: clampStr(payload.summaryNote || '', FIELD_LIMITS.examSummaryNote),
    questionsJson: (payload.questionsJson || '[]').slice(0, FIELD_LIMITS.examQuestionsJson),
    savedAssessmentId: clampStr(payload.savedAssessmentId || '', FIELD_LIMITS.id),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'examGradings', id), {
        examTitle: clean.examTitle,
        subject: clean.subject,
        classId: clean.classId,
        className: clean.className,
        studentId: clean.studentId,
        studentName: clean.studentName,
        date: clean.date,
        kkm: clean.kkm,
        scoringMode: clean.scoringMode,
        pointsPerCorrect: clean.pointsPerCorrect,
        totalQuestions: clean.totalQuestions,
        correctCount: clean.correctCount,
        wrongCount: clean.wrongCount,
        blankCount: clean.blankCount,
        score: clean.score,
        passedKkm: clean.passedKkm,
        answerKey: clean.answerKey,
        summaryNote: clean.summaryNote,
        questionsJson: clean.questionsJson,
        savedAssessmentId: clean.savedAssessmentId,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'examGradings', id), {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteExamGrading(gradingId: string): Promise<void> {
  const path = `examGradings/${gradingId}`;
  try {
    await deleteDoc(doc(db, 'examGradings', gradingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Master Kunci Jawaban Ulangan (Otomatis Dibawa) ---
export async function fetchExamAnswerKeys(uid: string): Promise<ExamAnswerKey[]> {
  const path = 'examAnswerKeys';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ExamAnswerKey, 'id'>) }))
      .sort((a, b) => a.subject.localeCompare(b.subject) || a.title.localeCompare(b.title));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveExamAnswerKey(
  uid: string,
  payload: Omit<ExamAnswerKey, 'id' | 'ownerId'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('key');
  const path = `examAnswerKeys/${id}`;

  const rawItems = Array.isArray(payload.items) ? payload.items.slice(0, 200) : [];
  const cleanItems: ExamAnswerKeyItem[] = rawItems.map((it, idx) => ({
    number: Math.round(clampNum(Number(it.number) || idx + 1, 1, 200)),
    answer: clampStr(String(it.answer || '-'), 160) || '-',
    questionType:
      it.questionType === 'isian' || it.questionType === 'uraian' ? it.questionType : 'pg',
  }));
  if (cleanItems.length === 0) {
    cleanItems.push({ number: 1, answer: '-', questionType: 'pg' });
  }

  const clean = {
    ownerId: uid,
    title: clampStr(payload.title || 'Kunci Jawaban Ulangan', FIELD_LIMITS.examTitle) || 'Kunci Jawaban Ulangan',
    subject: clampStr(payload.subject || DEFAULT_SUBJECTS[0], FIELD_LIMITS.subject) || DEFAULT_SUBJECTS[0],
    totalQuestions: Math.round(clampNum(payload.totalQuestions || cleanItems.length, 1, 200)),
    keyText: clampStr(payload.keyText || '1. -', FIELD_LIMITS.examAnswerKey) || '1. -',
    sourceFileName: clampStr(payload.sourceFileName || '', FIELD_LIMITS.examKeySourceFile),
    items: cleanItems,
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'examAnswerKeys', id), {
        title: clean.title,
        subject: clean.subject,
        totalQuestions: clean.totalQuestions,
        keyText: clean.keyText,
        sourceFileName: clean.sourceFileName,
        items: clean.items,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'examAnswerKeys', id), {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteExamAnswerKey(keyId: string): Promise<void> {
  const path = `examAnswerKeys/${keyId}`;
  try {
    await deleteDoc(doc(db, 'examAnswerKeys', keyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- User-Triggered Starter Sample Data ---
export async function seedSampleWorkspace(
  uid: string,
  displayName: string,
  hasProfile: boolean
): Promise<void> {
  const today = getTodayIsoDate();
  try {
    if (!hasProfile) {
      await saveTeacherProfile(
        uid,
        {
          name: displayName || 'Guru PAI SMP',
          nip: '',
          schoolName: 'SMP Negeri 1 Harapan Bangsa',
          academicYear: '2026/2027',
          semester: 'Ganjil',
          kktp: 75,
          subjects: [...DEFAULT_SUBJECTS],
        },
        false
      );
    }

    const class7AId = generateSafeId('cls7a');
    const class8AId = generateSafeId('cls8a');

    // Step 1: Create classes first (required by rules before referencing them)
    const batchClasses = writeBatch(db);
    batchClasses.set(doc(db, 'classes', class7AId), {
      ownerId: uid,
      name: 'VII-A',
      gradeLevel: '7',
      academicYear: '2026/2027',
      homeroomTeacher: 'Ibu Siti Aminah, S.Pd.',
      studentCount: 6,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batchClasses.set(doc(db, 'classes', class8AId), {
      ownerId: uid,
      name: 'VIII-A',
      gradeLevel: '8',
      academicYear: '2026/2027',
      homeroomTeacher: 'Bapak Hendra Wijaya, S.Pd.',
      studentCount: 5,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batchClasses.commit();

    // Step 2: Create students, schedules, sessions, assessments, and journals
    const students7A = [
      { id: generateSafeId('s7a1'), name: 'Ahmad Fauzan', nis: '2607001', gender: 'L' as const, orderIndex: 1 },
      { id: generateSafeId('s7a2'), name: 'Aisyah Putri Ramadhani', nis: '2607002', gender: 'P' as const, orderIndex: 2 },
      { id: generateSafeId('s7a3'), name: 'Bagas Pratama', nis: '2607003', gender: 'L' as const, orderIndex: 3 },
      { id: generateSafeId('s7a4'), name: 'Fatimah Az-Zahra', nis: '2607004', gender: 'P' as const, orderIndex: 4 },
      { id: generateSafeId('s7a5'), name: 'Muhammad Rizky', nis: '2607005', gender: 'L' as const, orderIndex: 5 },
      { id: generateSafeId('s7a6'), name: 'Nabila Khairunnisa', nis: '2607006', gender: 'P' as const, orderIndex: 6 },
    ];

    const students8A = [
      { id: generateSafeId('s8a1'), name: 'Daffa Al-Ghifari', nis: '2508001', gender: 'L' as const, orderIndex: 1 },
      { id: generateSafeId('s8a2'), name: 'Hana Salsabila', nis: '2508002', gender: 'P' as const, orderIndex: 2 },
      { id: generateSafeId('s8a3'), name: 'Irfan Hakim', nis: '2508003', gender: 'L' as const, orderIndex: 3 },
      { id: generateSafeId('s8a4'), name: 'Kayla Syifa', nis: '2508004', gender: 'P' as const, orderIndex: 4 },
      { id: generateSafeId('s8a5'), name: 'Zaki Maulana', nis: '2508005', gender: 'L' as const, orderIndex: 5 },
    ];

    const session7AId = generateSafeId('abs7a');
    const ass1Id = generateSafeId('ass1');
    const ass2Id = generateSafeId('ass2');

    const batchParents = writeBatch(db);
    students7A.forEach((s) => {
      batchParents.set(doc(db, 'students', s.id), {
        ownerId: uid,
        classId: class7AId,
        nis: s.nis,
        name: s.name,
        gender: s.gender,
        orderIndex: s.orderIndex,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    students8A.forEach((s) => {
      batchParents.set(doc(db, 'students', s.id), {
        ownerId: uid,
        classId: class8AId,
        nis: s.nis,
        name: s.name,
        gender: s.gender,
        orderIndex: s.orderIndex,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    batchParents.set(doc(db, 'schedules', generateSafeId('sch1')), {
      ownerId: uid,
      classId: class7AId,
      className: 'VII-A',
      subject: DEFAULT_SUBJECTS[0],
      dayOfWeek: 'Senin',
      periodStart: 1,
      periodEnd: 3,
      timeStart: '07:30',
      timeEnd: '09:30',
      room: 'Ruang 7A',
      topicNote: 'Tadarus & Bab 1 Al-Qur’an Pedoman Hidup',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batchParents.set(doc(db, 'schedules', generateSafeId('sch2')), {
      ownerId: uid,
      classId: class7AId,
      className: 'VII-A',
      subject: DEFAULT_SUBJECTS[1],
      dayOfWeek: 'Kamis',
      periodStart: 1,
      periodEnd: 2,
      timeStart: '07:30',
      timeEnd: '08:50',
      room: 'Musala Sekolah',
      topicNote: 'Tahsin Makharijul Huruf & Setoran Juz 30',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batchParents.set(doc(db, 'schedules', generateSafeId('sch3')), {
      ownerId: uid,
      classId: class8AId,
      className: 'VIII-A',
      subject: DEFAULT_SUBJECTS[0],
      dayOfWeek: 'Rabu',
      periodStart: 4,
      periodEnd: 6,
      timeStart: '10:00',
      timeEnd: '12:00',
      room: 'Ruang 8A / Musala',
      topicNote: 'Praktik Ibadah & Akhlak Mulia',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batchParents.set(doc(db, 'attendanceSessions', session7AId), {
      ownerId: uid,
      classId: class7AId,
      className: 'VII-A',
      subject: DEFAULT_SUBJECTS[0],
      date: today,
      meetingNumber: 1,
      presentCount: 5,
      sickCount: 1,
      permitCount: 0,
      absentCount: 0,
      notes: 'Pertemuan perdana, 1 siswa izin sakit dengan surat orang tua.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batchParents.set(doc(db, 'assessments', ass1Id), {
      ownerId: uid,
      classId: class7AId,
      className: 'VII-A',
      subject: DEFAULT_SUBJECTS[0],
      title: 'Praktik Tartil Q.S. an-Nisa/4:59',
      category: 'Praktik Ibadah',
      elementPai: "Al-Qur'an dan Hadis",
      date: today,
      maxScore: 100,
      weight: 30,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batchParents.set(doc(db, 'assessments', ass2Id), {
      ownerId: uid,
      classId: class7AId,
      className: 'VII-A',
      subject: DEFAULT_SUBJECTS[0],
      title: 'Sumatif 1: Al-Qur’an & Sunnah',
      category: 'Sumatif',
      elementPai: "Al-Qur'an dan Hadis",
      date: today,
      maxScore: 100,
      weight: 70,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batchParents.set(doc(db, 'journals', generateSafeId('jrn1')), {
      ownerId: uid,
      classId: class7AId,
      className: 'VII-A',
      subject: DEFAULT_SUBJECTS[0],
      date: today,
      periodRange: 'Jam ke 1-3',
      elementPai: "Al-Qur'an dan Hadis",
      topic: 'Al-Qur’an dan Sunnah sebagai Pedoman Hidup (Q.S. an-Nisa/4:59)',
      learningObjective: 'Siswa mampu membaca Q.S. an-Nisa/4:59 dengan tartil serta memahami hukum bacaan Alif Lam Syamsiyah dan Qamariyah.',
      activities: '1. Pembukaan, doa belajar, dan tadarus 10 menit.\n2. Penjelasan hukum bacaan Alif Lam.\n3. Latihan membaca berpasangan & evaluasi lisan.',
      reflection: 'Sebagian besar siswa sudah lancar membedakan Alif Lam Syamsiyah dan Qamariyah; 2 siswa perlu pendampingan makhraj.',
      followUp: 'Pendampingan membaca 10 menit sebelum jam pelajaran berikutnya.',
      attendanceSummary: 'H: 5 · S: 1 · I: 0 · A: 0',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batchParents.commit();

    // Step 3: Create attendanceEntries and grades referencing step 2 documents
    const batchChildren = writeBatch(db);
    students7A.forEach((s, idx) => {
      const status: AttendanceStatus = idx === 2 ? 'S' : 'H';
      batchChildren.set(doc(db, 'attendanceEntries', `${session7AId}_${s.id}`), {
        ownerId: uid,
        sessionId: session7AId,
        classId: class7AId,
        studentId: s.id,
        studentName: s.name,
        status,
        note: idx === 2 ? 'Demam, surat orang tua ada' : '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batchChildren.set(doc(db, 'grades', `${ass1Id}_${s.id}`), {
        ownerId: uid,
        classId: class7AId,
        assessmentId: ass1Id,
        studentId: s.id,
        score: [88, 92, 78, 94, 82, 86][idx],
        note: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batchChildren.set(doc(db, 'grades', `${ass2Id}_${s.id}`), {
        ownerId: uid,
        classId: class7AId,
        assessmentId: ass2Id,
        studentId: s.id,
        score: [84, 90, 74, 91, 80, 88][idx],
        note: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batchChildren.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedSampleWorkspace');
  }
}
