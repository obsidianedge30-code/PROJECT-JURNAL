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
