import {
  doc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { generateSafeId, getTodayIsoDate } from '../validation';
import { saveTeacherProfile } from './profile';
import {
  DEFAULT_SUBJECTS,
  type AttendanceStatus,
} from '../../types/pai';

// --- User-Triggered Starter Sample Data ---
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

    const session7AId = generateSafeId('abs7a');
    const ass1Id = generateSafeId('ass1');
    const ass2Id = generateSafeId('ass2');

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

    batchParents.set(doc(db, 'schedules', generateSafeId('sch1')), {
      ownerId: uid,
      classId: class7AId,
      className: 'VII-A',
      subject: DEFAULT_SUBJECTS[0],
      dayOfWeek: 'Senin',
      periodStart: 1,
      periodEnd: 3,
      timeStart: '07:30',
      timeEnd: '09:30',
      room: 'Ruang 7A',
      topicNote: 'Tadarus & Bab 1 Al-Qur’an Pedoman Hidup',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batchParents.set(doc(db, 'schedules', generateSafeId('sch2')), {
      ownerId: uid,
      classId: class7AId,
      className: 'VII-A',
      subject: DEFAULT_SUBJECTS[1],
      dayOfWeek: 'Kamis',
      periodStart: 1,
      periodEnd: 2,
      timeStart: '07:30',
      timeEnd: '08:50',
      room: 'Musala Sekolah',
      topicNote: 'Tahsin Makharijul Huruf & Setoran Juz 30',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batchParents.set(doc(db, 'schedules', generateSafeId('sch3')), {
      ownerId: uid,
      classId: class8AId,
      className: 'VIII-A',
      subject: DEFAULT_SUBJECTS[0],
      dayOfWeek: 'Rabu',
      periodStart: 4,
      periodEnd: 6,
      timeStart: '10:00',
      timeEnd: '12:00',
      room: 'Ruang 8A / Musala',
      topicNote: 'Praktik Ibadah & Akhlak Mulia',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batchParents.set(doc(db, 'attendanceSessions', session7AId), {
      ownerId: uid,
      classId: class7AId,
      className: 'VII-A',
      subject: DEFAULT_SUBJECTS[0],
      date: today,
      meetingNumber: 1,
      presentCount: 5,
      sickCount: 1,
      permitCount: 0,
      absentCount: 0,
      notes: 'Pertemuan perdana, 1 siswa izin sakit dengan surat orang tua.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batchParents.set(doc(db, 'assessments', ass1Id), {
      ownerId: uid,
      classId: class7AId,
      className: 'VII-A',
      subject: DEFAULT_SUBJECTS[0],
      title: 'Praktik Tartil Q.S. an-Nisa/4:59',
      category: 'Praktik Ibadah',
      elementPai: "Al-Qur'an dan Hadis",
      date: today,
      maxScore: 100,
      weight: 30,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batchParents.set(doc(db, 'assessments', ass2Id), {
      ownerId: uid,
      classId: class7AId,
      className: 'VII-A',
      subject: DEFAULT_SUBJECTS[0],
      title: 'Sumatif 1: Al-Qur’an & Sunnah',
      category: 'Sumatif',
      elementPai: "Al-Qur'an dan Hadis",
      date: today,
      maxScore: 100,
      weight: 70,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batchParents.set(doc(db, 'journals', generateSafeId('jrn1')), {
      ownerId: uid,
      classId: class7AId,
      className: 'VII-A',
      subject: DEFAULT_SUBJECTS[0],
      date: today,
      periodRange: 'Jam ke 1-3',
      elementPai: "Al-Qur'an dan Hadis",
      topic: 'Al-Qur’an dan Sunnah sebagai Pedoman Hidup (Q.S. an-Nisa/4:59)',
      learningObjective: 'Siswa mampu membaca Q.S. an-Nisa/4:59 dengan tartil serta memahami hukum bacaan Alif Lam Syamsiyah dan Qamariyah.',
      activities: '1. Pembukaan, doa belajar, dan tadarus 10 menit.\n2. Penjelasan hukum bacaan Alif Lam.\n3. Latihan membaca berpasangan & evaluasi lisan.',
      reflection: 'Sebagian besar siswa sudah lancar membedakan Alif Lam Syamsiyah dan Qamariyah; 2 siswa perlu pendampingan makhraj.',
      followUp: 'Pendampingan membaca 10 menit sebelum jam pelajaran berikutnya.',
      attendanceSummary: 'H: 5 · S: 1 · I: 0 · A: 0',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batchParents.commit();

    // Step 3: Create attendanceEntries and grades referencing step 2 documents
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
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedSampleWorkspace');
  }
}
