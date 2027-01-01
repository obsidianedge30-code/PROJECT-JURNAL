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
import { clampStr, FIELD_LIMITS, generateSafeId } from '../validation';
import {
  DEFAULT_SUBJECTS,
  type TeachingJournal,
} from '../../types/pai';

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
