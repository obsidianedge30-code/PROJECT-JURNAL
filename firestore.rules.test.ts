/**
 * Security Rules Verification Specification (Emulator Test Suite)
 * Verifies all 12 Dirty Dozen payloads against firestore.rules.
 */
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp, collection, query, where, getDocs } from 'firebase/firestore';
import fs from 'fs';

let testEnv: RulesTestEnvironment;

export async function runSecurityRulesAudit() {
  testEnv = await initializeTestEnvironment({
    projectId: 'pai-smp-security-audit',
    firestore: {
      rules: fs.readFileSync('firestore.rules', 'utf8'),
    },
  });

  const teacherA = testEnv.authenticatedContext('teacher-a', { email: 'a@guru.smp.belajar.id', email_verified: true });
  const teacherB = testEnv.authenticatedContext('teacher-b', { email: 'b@guru.smp.belajar.id', email_verified: true });
  const unverified = testEnv.authenticatedContext('teacher-u', { email: 'u@guru.smp.belajar.id', email_verified: false });
  const unauth = testEnv.unauthenticatedContext();

  // Seed valid class for Teacher B via admin bypass
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'classes', 'class-b'), {
      ownerId: 'teacher-b',
      name: '7B',
      gradeLevel: '7',
      academicYear: '2026/2027',
      studentCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  });

  // 1. Unauthenticated read fails
  await assertFails(getDoc(doc(unauth.firestore(), 'classes', 'class-b')));

  // 2. Unverified email write fails
  await assertFails(
    setDoc(doc(unverified.firestore(), 'teachers', 'teacher-u'), {
      ownerId: 'teacher-u',
      name: 'Guru Unverified',
      schoolName: 'SMPN 1',
      academicYear: '2026/2027',
      semester: 'Ganjil',
      kktp: 75,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 3. Identity spoofing on create fails
  await assertFails(
    setDoc(doc(teacherA.firestore(), 'classes', 'class-a'), {
      ownerId: 'teacher-b',
      name: '7A',
      gradeLevel: '7',
      academicYear: '2026/2027',
      studentCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // Valid create for Teacher A
  await assertSucceeds(
    setDoc(doc(teacherA.firestore(), 'classes', 'class-a'), {
      ownerId: 'teacher-a',
      name: '7A',
      gradeLevel: '7',
      academicYear: '2026/2027',
      studentCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 4. Cross-tenant list fails
  await assertFails(
    getDocs(query(collection(teacherA.firestore(), 'classes'), where('ownerId', '==', 'teacher-b')))
  );

  // 5. Orphaned student fails
  await assertFails(
    setDoc(doc(teacherA.firestore(), 'students', 'stu-1'), {
      ownerId: 'teacher-a',
      classId: 'missing-class',
      name: 'Ahmad',
      gender: 'L',
      orderIndex: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 6. Cross-tenant parent hijack fails
  await assertFails(
    setDoc(doc(teacherA.firestore(), 'students', 'stu-2'), {
      ownerId: 'teacher-a',
      classId: 'class-b',
      name: 'Budi',
      gender: 'L',
      orderIndex: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 7. Shadow field injection fails
  await assertFails(
    setDoc(doc(teacherA.firestore(), 'journals', 'j-1'), {
      ownerId: 'teacher-a',
      classId: 'class-a',
      className: '7A',
      date: '2026-12-06',
      periodRange: '1-2',
      elementPai: 'Akhlak',
      topic: 'Jujur',
      learningObjective: 'Memahami makna jujur',
      activities: 'Diskusi kelompok',
      isApprovedByPrincipal: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 8. Path ID poisoning fails
  await assertFails(
    setDoc(doc(teacherA.firestore(), 'classes', 'bad$id!'), {
      ownerId: 'teacher-a',
      name: '7C',
      gradeLevel: '7',
      academicYear: '2026/2027',
      studentCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 9. Oversized payload fails
  await assertFails(
    setDoc(doc(teacherA.firestore(), 'journals', 'j-2'), {
      ownerId: 'teacher-a',
      classId: 'class-a',
      className: '7A',
      date: '2026-12-06',
      periodRange: '1-2',
      elementPai: 'Akhlak',
      topic: 'Jujur',
      learningObjective: 'Memahami makna jujur',
      activities: 'x'.repeat(1500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 10. Client timestamp tampering fails
  await assertFails(
    setDoc(doc(teacherA.firestore(), 'assessments', 'ass-1'), {
      ownerId: 'teacher-a',
      classId: 'class-a',
      className: '7A',
      title: 'Ulangan 1',
      category: 'Sumatif',
      elementPai: 'Akhlak',
      date: '2026-12-06',
      maxScore: 100,
      weight: 1,
      createdAt: new Date('2020-01-01'),
      updatedAt: serverTimestamp(),
    })
  );

  // 11. Immutable owner reassignment fails
  await assertFails(
    updateDoc(doc(teacherA.firestore(), 'classes', 'class-a'), {
      ownerId: 'teacher-b',
      updatedAt: serverTimestamp(),
    })
  );

  // 12. Out-of-range score fails
  await assertFails(
    setDoc(doc(teacherA.firestore(), 'grades', 'g-1'), {
      ownerId: 'teacher-a',
      classId: 'class-a',
      assessmentId: 'ass-1',
      studentId: 'stu-1',
      score: 150,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  await testEnv.cleanup();
}
