import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { clampNum, clampStr, FIELD_LIMITS, generateSafeId } from '../validation';
import {
  DEFAULT_SUBJECTS,
  type TeachingSchedule,
} from '../../types/pai';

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
