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

  // Seed valid classes and relational parents via admin bypass
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const now = new Date();
    const makeClass = (id: string, ownerId: string, name: string) => ({
      ownerId, name, gradeLevel: '7', academicYear: '2026/2027', studentCount: 0,
      createdAt: now, updatedAt: now,
    });
    const makeStudent = (id: string, ownerId: string, classId: string, name: string) => ({
      ownerId, classId, name, gender: 'L', orderIndex: 1,
      createdAt: now, updatedAt: now,
    });
    const makeSession = (id: string, ownerId: string, classId: string) => ({
      ownerId, classId, className: '7A', date: '2026-12-06', meetingNumber: 1,
      presentCount: 0, sickCount: 0, permitCount: 0, absentCount: 0,
      createdAt: now, updatedAt: now,
    });
    const makeAssessment = (id: string, ownerId: string, classId: string) => ({
      ownerId, classId, className: '7A', title: 'Ulangan 1', category: 'Sumatif',
      elementPai: 'Akhlak', date: '2026-12-06', maxScore: 100, weight: 1,
      createdAt: now, updatedAt: now,
    });

    await setDoc(doc(db, 'classes', 'class-b'), makeClass('class-b', 'teacher-b', '7B'));
    await setDoc(doc(db, 'classes', 'class-a2'), makeClass('class-a2', 'teacher-a', '8A'));
    await setDoc(doc(db, 'students', 'stu-a'), makeStudent('stu-a', 'teacher-a', 'class-a', 'Ahmad'));
    await setDoc(doc(db, 'students', 'stu-a2'), makeStudent('stu-a2', 'teacher-a', 'class-a2', 'Budi'));
    await setDoc(doc(db, 'students', 'stu-b'), makeStudent('stu-b', 'teacher-b', 'class-b', 'Citra'));
    await setDoc(doc(db, 'attendanceSessions', 'sess-a'), makeSession('sess-a', 'teacher-a', 'class-a'));
    await setDoc(doc(db, 'attendanceSessions', 'sess-a2'), makeSession('sess-a2', 'teacher-a', 'class-a2'));
    await setDoc(doc(db, 'attendanceSessions', 'sess-b'), makeSession('sess-b', 'teacher-b', 'class-b'));
    await setDoc(doc(db, 'assessments', 'ass-a'), makeAssessment('ass-a', 'teacher-a', 'class-a'));
    await setDoc(doc(db, 'assessments', 'ass-b'), makeAssessment('ass-b', 'teacher-b', 'class-b'));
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

  // --- Master Gate: relational ownership & consistency for attendanceEntries / grades ---

  const entryPayload = (sessionId: string, classId: string, studentId: string) => ({
    ownerId: 'teacher-a',
    sessionId, classId, studentId,
    studentName: 'Ahmad', status: 'H',
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
  const gradePayload = (assessmentId: string, classId: string, studentId: string) => ({
    ownerId: 'teacher-a',
    assessmentId, classId, studentId,
    score: 90,
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });

  // Valid entry & grade within the same owned class
  await assertSucceeds(setDoc(doc(teacherA.firestore(), 'attendanceEntries', 'entry-ok'),
    entryPayload('sess-a', 'class-a', 'stu-a')));
  await assertSucceeds(setDoc(doc(teacherA.firestore(), 'grades', 'grade-ok'),
    gradePayload('ass-a', 'class-a', 'stu-a')));

  // Orphaned / cross-tenant / mismatched parents
  await assertFails(setDoc(doc(teacherA.firestore(), 'attendanceEntries', 'entry-e1'),
    entryPayload('missing-session', 'class-a', 'stu-a')));
  await assertFails(setDoc(doc(teacherA.firestore(), 'attendanceEntries', 'entry-e2'),
    entryPayload('sess-b', 'class-a', 'stu-a')));
  await assertFails(setDoc(doc(teacherA.firestore(), 'attendanceEntries', 'entry-e3'),
    entryPayload('sess-a', 'class-a', 'stu-b')));
  await assertFails(setDoc(doc(teacherA.firestore(), 'attendanceEntries', 'entry-e4'),
    entryPayload('sess-a2', 'class-a', 'stu-a')));
  await assertFails(setDoc(doc(teacherA.firestore(), 'grades', 'grade-e1'),
    gradePayload('missing-assessment', 'class-a', 'stu-a')));
  await assertFails(setDoc(doc(teacherA.firestore(), 'grades', 'grade-e2'),
    gradePayload('ass-b', 'class-a', 'stu-a')));
  await assertFails(setDoc(doc(teacherA.firestore(), 'grades', 'grade-e3'),
    gradePayload('ass-a', 'class-a', 'stu-b')));
  await assertFails(setDoc(doc(teacherA.firestore(), 'grades', 'grade-e4'),
    gradePayload('ass-a', 'class-a', 'stu-a2')));

  // Immutable relational parent IDs on update
  await assertFails(updateDoc(doc(teacherA.firestore(), 'attendanceEntries', 'entry-ok'), {
    sessionId: 'sess-a2', updatedAt: serverTimestamp(),
  }));
  await assertFails(updateDoc(doc(teacherA.firestore(), 'grades', 'grade-ok'), {
    assessmentId: 'ass-b', updatedAt: serverTimestamp(),
  }));
  await assertFails(updateDoc(doc(teacherA.firestore(), 'grades', 'grade-ok'), {
    studentId: 'stu-a2', updatedAt: serverTimestamp(),
  }));

  // Legitimate status/score updates still succeed
  await assertSucceeds(updateDoc(doc(teacherA.firestore(), 'attendanceEntries', 'entry-ok'), {
    status: 'S', updatedAt: serverTimestamp(),
  }));
  await assertSucceeds(updateDoc(doc(teacherA.firestore(), 'grades', 'grade-ok'), {
    score: 95, updatedAt: serverTimestamp(),
  }));

  await testEnv.cleanup();
}
