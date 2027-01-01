import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { clampNum, clampStr, FIELD_LIMITS, generateSafeId } from '../validation';
import {
  type Student,
} from '../../types/pai';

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
