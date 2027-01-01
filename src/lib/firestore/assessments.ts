import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { clampNum, clampStr, FIELD_LIMITS, generateSafeId } from '../validation';
import { deleteQueryRefsInBatches } from './shared';
import {
  DEFAULT_SUBJECTS,
  type Assessment,
  type StudentGrade,
} from '../../types/pai';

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
