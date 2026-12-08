export const FIELD_LIMITS = {
  id: 128,
  teacherName: 120,
  nip: 40,
  schoolName: 160,
  academicYear: 20,
  subject: 100,
  className: 40,
  homeroomTeacher: 120,
  nis: 30,
  studentName: 120,
  timeStr: 10,
  room: 60,
  topicNote: 200,
  sessionNotes: 300,
  sessionTopic: 200,
  sessionNextTopic: 200,
  entryNote: 200,
  assessmentTitle: 120,
  gradeNote: 200,
  periodRange: 30,
  journalTopic: 160,
  learningObjective: 500,
  activities: 1000,
  reflection: 600,
  followUp: 400,
  attendanceSummary: 120,
  kaldikTitle: 140,
  kaldikNotes: 300,
  kaldikSourceFile: 180,
  kdCode: 30,
  topicTitle: 160,
  competencyBasic: 800,
  indicators: 1500,
  subMaterials: 1500,
  bookTitle: 160,
  bookAuthor: 140,
  bookSummary: 800,
  pageRange: 40,
  lkpdTitle: 180,
  lkpdObjectives: 1200,
  lkpdTools: 600,
  lkpdSteps: 1800,
  lkpdActivities: 4500,
  lkpdRubric: 1800,
  modulTitle: 180,
  modulPhase: 40,
  modulKompetensiAwal: 1000,
  modulProfilPelajar: 800,
  modulSaranaPrasarana: 800,
  modulTargetPesertaDidik: 400,
  modulModelPembelajaran: 300,
  modulCapaianPembelajaran: 1500,
  modulTujuanPembelajaran: 1500,
  modulPemahamanBermakna: 1000,
  modulPertanyaanPemantik: 1000,
  modulKegiatanPembelajaran: 6000,
  modulAsesmen: 3500,
  modulPengayaanRemedial: 1500,
  modulRefleksi: 1200,
  modulBahanBacaan: 2500,
  modulGlosarium: 2000,
  modulDaftarPustaka: 1200,
  examTitle: 140,
  examAnswerKey: 4000,
  examKeySourceFile: 180,
  examSummaryNote: 600,
  examQuestionsJson: 6000,
} as const;

export function clampStr(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export function clampNum(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

export function generateSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20) || 'doc';
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${cleanPrefix}_${Date.now().toString(36)}_${rand}`;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatIndonesianDate(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const months = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  return `${d} ${months[(m || 1) - 1]} ${y}`;
}
