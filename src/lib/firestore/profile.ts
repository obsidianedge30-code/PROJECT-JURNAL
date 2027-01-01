import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { clampNum, clampStr, FIELD_LIMITS } from '../validation';
import {
  DEFAULT_SUBJECTS,
  type TeacherProfile,
} from '../../types/pai';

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
