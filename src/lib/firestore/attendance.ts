import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { clampNum, clampStr, FIELD_LIMITS, generateSafeId } from '../validation';
import { deleteQueryRefsInBatches } from './shared';
import {
  DEFAULT_SUBJECTS,
  type AttendanceEntry,
  type AttendanceSession,
  type AttendanceStatus,
} from '../../types/pai';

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
