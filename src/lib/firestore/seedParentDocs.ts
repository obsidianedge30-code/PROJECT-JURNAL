import { doc, serverTimestamp, type WriteBatch } from 'firebase/firestore';
import { db } from '../firebase';
import { generateSafeId } from '../validation';
import { DEFAULT_SUBJECTS } from '../../types/pai';

export interface SeedParentDocsContext {
  uid: string;
  today: string;
  class7AId: string;
  class8AId: string;
  session7AId: string;
  ass1Id: string;
  ass2Id: string;
}

export function addSeedParentDocs(batch: WriteBatch, ctx: SeedParentDocsContext): void {
  const { uid, today, class7AId, class8AId, session7AId, ass1Id, ass2Id } = ctx;

  batch.set(doc(db, 'schedules', generateSafeId('sch1')), {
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
  batch.set(doc(db, 'schedules', generateSafeId('sch2')), {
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
  batch.set(doc(db, 'schedules', generateSafeId('sch3')), {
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

  batch.set(doc(db, 'attendanceSessions', session7AId), {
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

  batch.set(doc(db, 'assessments', ass1Id), {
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
  batch.set(doc(db, 'assessments', ass2Id), {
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

  batch.set(doc(db, 'journals', generateSafeId('jrn1')), {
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
}
