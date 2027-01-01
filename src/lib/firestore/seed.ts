import {
  doc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { generateSafeId, getTodayIsoDate } from '../validation';
import { saveTeacherProfile } from './profile';
import { DEFAULT_SUBJECTS } from '../../types/pai';

// --- User-Triggered Starter Sample Data ---
import { buildSeedStudents, seedChildrenBatch, seedParentBatch } from './seedBatches';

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
    const { students7A, students8A } = buildSeedStudents();

    const session7AId = generateSafeId('abs7a');
    const ass1Id = generateSafeId('ass1');
    const ass2Id = generateSafeId('ass2');

    await seedParentBatch({ uid, today, class7AId, class8AId, students7A, students8A, session7AId, ass1Id, ass2Id });

    await seedChildrenBatch({ uid, class7AId, students7A, session7AId, ass1Id, ass2Id });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedSampleWorkspace');
  }
}
