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
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { clampStr, FIELD_LIMITS, generateSafeId } from '../validation';
import { deleteQueryRefsInBatches } from './shared';
import {
  type ClassRoom,
} from '../../types/pai';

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
