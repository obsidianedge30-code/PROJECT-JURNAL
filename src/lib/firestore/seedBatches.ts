import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';
import { generateSafeId } from '../validation';
import type { AttendanceStatus } from '../../types/pai';

type SeedStudent = { id: string; name: string; nis: string; gender: 'L' | 'P'; orderIndex: number };

import { addSeedParentDocs } from './seedParentDocs';

export function buildSeedStudents(): { students7A: SeedStudent[]; students8A: SeedStudent[] } {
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
  return { students7A, students8A };
}

export interface SeedParentBatchArgs {
  uid: string;
  today: string;
  class7AId: string;
  class8AId: string;
  students7A: SeedStudent[];
  students8A: SeedStudent[];
  session7AId: string;
  ass1Id: string;
  ass2Id: string;
}

export async function seedParentBatch(args: SeedParentBatchArgs): Promise<void> {
  const { uid, today, class7AId, class8AId, students7A, students8A, session7AId, ass1Id, ass2Id } = args;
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

  addSeedParentDocs(batchParents, { uid, today, class7AId, class8AId, session7AId, ass1Id, ass2Id });

  await batchParents.commit();
}

export interface SeedChildrenBatchArgs {
  uid: string;
  class7AId: string;
  students7A: SeedStudent[];
  session7AId: string;
  ass1Id: string;
  ass2Id: string;
}

export async function seedChildrenBatch(args: SeedChildrenBatchArgs): Promise<void> {
  const { uid, class7AId, students7A, session7AId, ass1Id, ass2Id } = args;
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
}
