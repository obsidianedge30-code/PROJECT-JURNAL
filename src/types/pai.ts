export type DayOfWeek = 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';

export const DAYS_OF_WEEK: DayOfWeek[] = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

export const DEFAULT_SUBJECTS: string[] = [
  "Pendidikan Al-Qur'an dan Budi Pekerti",
  "Pendidikan Al-Qur'an",
];

export type ElementPai =
  | "Al-Qur'an dan Hadis"
  | 'Akidah'
  | 'Akhlak'
  | 'Fikih'
  | 'Sejarah Peradaban Islam'
  | 'Umum';

export const PAI_ELEMENTS: ElementPai[] = [
  "Al-Qur'an dan Hadis",
  'Akidah',
  'Akhlak',
  'Fikih',
  'Sejarah Peradaban Islam',
];

export function subjectUsesPaiElements(subject?: string): boolean {
  const lower = (subject || '').toLowerCase();
  const isAlQuranOnly =
    (lower.includes("al-qur'an") || lower.includes('al-quran') || lower.includes('alquran')) &&
    !lower.includes('budi pekerti');
  return !isAlQuranOnly;
}

export type AssessmentCategory =
  | 'Formatif'
  | 'Sumatif'
  | 'Praktik Ibadah'
  | 'PTS/PAS'
  | 'Sikap';

export const ASSESSMENT_CATEGORIES: AssessmentCategory[] = [
  'Formatif',
  'Sumatif',
  'Praktik Ibadah',
  'PTS/PAS',
  'Sikap',
];

export type AttendanceStatus = 'H' | 'S' | 'I' | 'A';

export const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  H: 'Hadir',
  S: 'Sakit',
  I: 'Izin',
  A: 'Alpa',
};

export interface TeacherProfile {
  id: string;
  ownerId: string;
  name: string;
  nip?: string;
  schoolName: string;
  academicYear: string;
  semester: 'Ganjil' | 'Genap';
  kktp: number;
  subjects?: string[];
}

export interface ClassRoom {
  id: string;
  ownerId: string;
  name: string;
  gradeLevel: '7' | '8' | '9';
  academicYear: string;
  homeroomTeacher?: string;
  studentCount: number;
}

export interface Student {
  id: string;
  ownerId: string;
  classId: string;
  nis?: string;
  name: string;
  gender: 'L' | 'P';
  orderIndex: number;
}

export interface TeachingSchedule {
  id: string;
  ownerId: string;
  classId: string;
  className: string;
  subject?: string;
  dayOfWeek: DayOfWeek;
  periodStart: number;
  periodEnd: number;
  timeStart: string;
  timeEnd: string;
  room?: string;
  topicNote?: string;
}

export interface AttendanceSession {
  id: string;
  ownerId: string;
  classId: string;
  className: string;
  subject?: string;
  date: string;
  meetingNumber: number;
  presentCount: number;
  sickCount: number;
  permitCount: number;
  absentCount: number;
  notes?: string;
  topic?: string;
  nextTopic?: string;
}

export interface AttendanceEntry {
  id: string;
  ownerId: string;
  sessionId: string;
  classId: string;
  studentId: string;
  studentName: string;
  status: AttendanceStatus;
  note?: string;
}

export interface Assessment {
  id: string;
  ownerId: string;
  classId: string;
  className: string;
  subject?: string;
  title: string;
  category: AssessmentCategory;
  elementPai: ElementPai;
  date: string;
  maxScore: number;
  weight: number;
}

export interface StudentGrade {
  id: string;
  ownerId: string;
  classId: string;
  assessmentId: string;
  studentId: string;
  score: number;
  note?: string;
}

export interface TeachingJournal {
  id: string;
  ownerId: string;
  classId: string;
  className: string;
  subject?: string;
  date: string;
  periodRange: string;
  elementPai: ElementPai;
  topic: string;
  learningObjective: string;
  activities: string;
  reflection?: string;
  followUp?: string;
  attendanceSummary?: string;
}

export type KaldikCategory =
  | 'Hari Efektif'
  | 'Hari Libur'
  | 'Ujian / Asesmen'
  | 'Kegiatan Sekolah'
  | 'Pembagian Rapor'
  | 'Libur Semester';

export const KALDIK_CATEGORIES: KaldikCategory[] = [
  'Hari Efektif',
  'Hari Libur',
  'Ujian / Asesmen',
  'Kegiatan Sekolah',
  'Pembagian Rapor',
  'Libur Semester',
];

export interface KaldikEvent {
  id: string;
  ownerId: string;
  academicYear: string;
  semester: 'Ganjil' | 'Genap';
  title: string;
  startDate: string;
  endDate: string;
  category: KaldikCategory;
  notes?: string;
  sourceFile?: string;
}

export interface CurriculumItem {
  id: string;
  ownerId: string;
  subject: string;
  gradeLevel: '7' | '8' | '9';
  semester: 'Ganjil' | 'Genap';
  elementPai: ElementPai;
  kdCode?: string;
  topicTitle: string;
  competencyBasic: string;
  indicators: string;
  subMaterials?: string;
  allocationJp: number;
  bookId?: string;
  pageRange?: string;
}

export interface Textbook {
  id: string;
  ownerId: string;
  title: string;
  fileName: string;
  subject: string;
  gradeLevel: '7' | '8' | '9';
  authorOrPublisher?: string;
  summary?: string;
  chapterCount: number;
  fileSizeBytes: number;
}

export interface LkpdWorksheet {
  id: string;
  ownerId: string;
  subject: string;
  gradeLevel: '7' | '8' | '9';
  semester: 'Ganjil' | 'Genap';
  elementPai: ElementPai;
  kdCode?: string;
  topicTitle: string;
  lkpdTitle: string;
  competencyBasic: string;
  indicators: string;
  learningObjectives: string;
  toolsAndMaterials?: string;
  workSteps: string;
  activitiesAndQuestions: string;
  assessmentRubric: string;
  estimatedMinutes: number;
  bookId?: string;
  curriculumItemId?: string;
  pageRange?: string;
}

export interface ModulAjar {
  id: string;
  ownerId: string;
  subject: string;
  gradeLevel: '7' | '8' | '9';
  semester: 'Ganjil' | 'Genap';
  elementPai: ElementPai;
  kdCode?: string;
  topicTitle: string;
  moduleTitle: string;
  phase: string;
  allocationJp: number;
  meetingCount: number;
  kompetensiAwal: string;
  profilPelajar: string;
  saranaPrasarana: string;
  targetPesertaDidik: string;
  modelPembelajaran: string;
  capaianPembelajaran: string;
  tujuanPembelajaran: string;
  pemahamanBermakna: string;
  pertanyaanPemantik: string;
  kegiatanPembelajaran: string;
  asesmen: string;
  pengayaanRemedial: string;
  refleksi: string;
  bahanBacaan: string;
  glosarium: string;
  daftarPustaka: string;
  bookId?: string;
  curriculumItemId?: string;
  pageRange?: string;
}

export type ExamQuestionStatus = 'benar' | 'salah' | 'kosong' | 'perlu_cek';

export interface ExamGradingQuestion {
  number: number;
  studentAnswer: string;
  correctAnswer: string;
  status: ExamQuestionStatus;
  note?: string;
}

export type ExamScoringMode = 'per_question' | 'auto_100';

export interface ExamGradingRecord {
  id: string;
  ownerId: string;
  examTitle: string;
  subject: string;
  classId?: string;
  className?: string;
  studentId?: string;
  studentName: string;
  date: string;
  kkm: number;
  scoringMode: ExamScoringMode;
  pointsPerCorrect: number;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  score: number;
  passedKkm: boolean;
  answerKey?: string;
  summaryNote?: string;
  questionsJson: string;
  savedAssessmentId?: string;
}

export interface ExamAnswerKeyItem {
  number: number;
  answer: string;
  questionType?: 'pg' | 'isian' | 'uraian';
}

export interface ExamAnswerKey {
  id: string;
  ownerId: string;
  title: string;
  subject: string;
  totalQuestions: number;
  keyText: string;
  sourceFileName?: string;
  items: ExamAnswerKeyItem[];
}

export type WorkspaceTab =
  | 'beranda'
  | 'analisis'
  | 'kelas'
  | 'jadwal'
  | 'absensi'
  | 'nilai'
  | 'ulangan'
  | 'jurnal'
  | 'materi'
  | 'buku'
  | 'lkpd'
  | 'modul'
  | 'kaldik';

export interface PaiTopicTemplate {
  gradeLevel: '7' | '8' | '9';
  subjectGroup: string;
  elementPai: ElementPai;
  topic: string;
  learningObjective: string;
  activities: string;
}

export const PAI_CURRICULUM_TEMPLATES: PaiTopicTemplate[] = [
  {
    gradeLevel: '7',
    subjectGroup: "Pendidikan Al-Qur'an dan Budi Pekerti",
    elementPai: "Al-Qur'an dan Hadis",
    topic: 'Al-Qur’an dan Sunnah sebagai Pedoman Hidup (Q.S. an-Nisa/4:59 & an-Nahl/16:64)',
    learningObjective: 'Peserta didik mampu membaca dengan tartil, mengidentifikasi hukum bacaan alif lam syamsiyah dan qamariyah, serta menjelaskan kedudukan Al-Qur’an dan Hadis.',
    activities: '1. Pembukaan & tadarus bersama.\n2. Latihan membaca Q.S. an-Nisa/4:59 per kelompok.\n3. Diskusi penerapan pedoman Al-Qur’an di sekolah.\n4. Umpan balik & doa penutup.',
  },
  {
    gradeLevel: '7',
    subjectGroup: "Pendidikan Al-Qur'an",
    elementPai: 'Umum',
    topic: 'Makharijul Huruf & Hukum Bacaan Nun Sukun / Tanwin (Izhar, Idgham, Iqlab, Ikhfa)',
    learningObjective: 'Peserta didik mampu melafalkan huruf hijaiyah sesuai makhraj serta membedakan dan mempraktikkan hukum bacaan nun sukun/tanwin pada Juz 30.',
    activities: '1. Talaqqi & latihan pelafalan makharijul huruf.\n2. Identifikasi hukum nun sukun pada Q.S. an-Naba.\n3. Simak bacaan berpasangan & koreksi tajwid.',
  },
  {
    gradeLevel: '7',
    subjectGroup: "Pendidikan Al-Qur'an",
    elementPai: 'Umum',
    topic: 'Setoran Hafalan Juz 30 (Q.S. an-Naba’ s.d. al-Mutaffifin)',
    learningObjective: 'Peserta didik mampu menghafal surat pendek pilihan Juz 30 dengan kelancaran, makhraj, dan waqaf yang tepat.',
    activities: '1. Murajaah klasikal 10 menit.\n2. Setoran hafalan individu ke guru.\n3. Pencatatan capaian ayat dan perbaikan tajwid.',
  },
  {
    gradeLevel: '7',
    subjectGroup: "Pendidikan Al-Qur'an dan Budi Pekerti",
    elementPai: 'Akidah',
    topic: 'Meneladani Nama dan Sifat Allah (Al-Asma’ al-Husna: al-Alim, al-Khabir, as-Sami’, al-Basir)',
    learningObjective: 'Peserta didik mampu memahami makna empat Asmaul Husna dan menampilkannya dalam perilaku teliti, jujur, dan gemar mencari ilmu.',
    activities: '1. Apersepsi kisah keteladanan.\n2. Eksplorasi dalil naqli & diskusi studi kasus sehari-hari.\n3. Penugasan jurnal refleksi perilaku.\n4. Kesimpulan.',
  },
  {
    gradeLevel: '7',
    subjectGroup: "Pendidikan Al-Qur'an dan Budi Pekerti",
    elementPai: 'Fikih',
    topic: 'Sujud Syukur, Sujud Sahwi, dan Sujud Tilawah',
    learningObjective: 'Peserta didik mampu menjelaskan ketentuan serta mempraktikkan tata cara sujud syukur, sahwi, dan tilawah dengan tertib.',
    activities: '1. Demonstrasi bacaan dan gerakan sujud.\n2. Praktik berpasangan di musala sekolah.\n3. Penilaian praktik ibadah & tanya jawab.',
  },
  {
    gradeLevel: '8',
    subjectGroup: "Pendidikan Al-Qur'an",
    elementPai: 'Umum',
    topic: 'Hukum Bacaan Mad Thabi’i dan Mad Far’i (Mad Wajib Muttasil & Mad Jaiz Munfasil)',
    learningObjective: 'Peserta didik mampu menerapkan panjang harakat mad thabi’i dan mad far’i secara konsisten saat membaca Al-Qur’an.',
    activities: '1. Penjelasan kadar panjang harakat mad.\n2. Praktik tartil surat pilihan di Juz 1–2.\n3. Penilaian kelancaran & ketepatan panjang bacaan.',
  },
  {
    gradeLevel: '8',
    subjectGroup: "Pendidikan Al-Qur'an dan Budi Pekerti",
    elementPai: 'Akhlak',
    topic: 'Menjadi Pribadi Berintegritas dengan Sifat Amanah dan Jujur',
    learningObjective: 'Peserta didik mampu menganalisis manfaat sikap amanah dan jujur dalam pergaulan remaja serta membiasakannya dalam kehidupan sekolah.',
    activities: '1. Menyimak simulasi dilema kejujuran di sekolah.\n2. Diskusi kelompok nilai budi pekerti.\n3. Penyusunan komitmen karakter kelas.',
  },
  {
    gradeLevel: '9',
    subjectGroup: "Pendidikan Al-Qur'an",
    elementPai: 'Umum',
    topic: 'Tanda Waqaf, Gharib, dan Kelancaran Tilawah Al-Qur’an',
    learningObjective: 'Peserta didik mampu mengenali tanda waqaf dan bacaan gharib (saktah, imalah, isymam) serta membaca Al-Qur’an dengan tartil.',
    activities: '1. Pengenalan tanda waqaf dan ayat gharib.\n2. Praktik membaca ayat-ayat pilihan.\n3. Evaluasi tartil individu.',
  },
  {
    gradeLevel: '9',
    subjectGroup: "Pendidikan Al-Qur'an dan Budi Pekerti",
    elementPai: 'Fikih',
    topic: 'Ketentuan Penyembelihan Hewan, Akikah, dan Kurban',
    learningObjective: 'Peserta didik mampu memahami syarat sah penyembelihan hewan secara syari serta hikmah ibadah akikah dan kurban sebagai kepedulian sosial.',
    activities: '1. Penjelasan materi & studi kasus tata cara penyembelihan.\n2. Simulasi pembagian daging kurban yang adil.\n3. Evaluasi pemahaman.',
  },
];
