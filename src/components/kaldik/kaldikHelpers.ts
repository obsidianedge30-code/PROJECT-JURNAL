import type { KaldikCategory } from '../../types/pai';

export interface DraftParsedEvent {
  localId: string;
  title: string;
  startDate: string;
  endDate: string;
  category: KaldikCategory;
  semester: 'Ganjil' | 'Genap';
  notes: string;
}

export interface ParsedPreviewState {
  academicYear: string;
  sourceTitle: string;
  summary: string;
  fileName: string;
  events: DraftParsedEvent[];
}

export const INDONESIAN_MONTHS = [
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

export const SHORT_WEEKDAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export const CATEGORY_PRIORITY: Record<KaldikCategory, number> = {
  'Hari Libur': 6,
  'Libur Semester': 5,
  'Pembagian Rapor': 4,
  'Ujian / Asesmen': 3,
  'Kegiatan Sekolah': 2,
  'Hari Efektif': 1,
};

export const CATEGORY_STYLES: Record<
  KaldikCategory,
  {
    swatch: string;
    cellBg: string;
    cellText: string;
    cellBorder: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
  }
> = {
  'Hari Efektif': {
    swatch: 'bg-emerald-600',
    cellBg: 'bg-emerald-50',
    cellText: 'text-emerald-900',
    cellBorder: 'border-emerald-300',
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-800',
    badgeBorder: 'border-emerald-200',
  },
  'Hari Libur': {
    swatch: 'bg-rose-600',
    cellBg: 'bg-rose-100',
    cellText: 'text-rose-950',
    cellBorder: 'border-rose-300',
    badgeBg: 'bg-rose-50',
    badgeText: 'text-rose-800',
    badgeBorder: 'border-rose-200',
  },
  'Ujian / Asesmen': {
    swatch: 'bg-amber-500',
    cellBg: 'bg-amber-100',
    cellText: 'text-amber-950',
    cellBorder: 'border-amber-300',
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-900',
    badgeBorder: 'border-amber-200',
  },
  'Kegiatan Sekolah': {
    swatch: 'bg-sky-600',
    cellBg: 'bg-sky-100',
    cellText: 'text-sky-950',
    cellBorder: 'border-sky-300',
    badgeBg: 'bg-sky-50',
    badgeText: 'text-sky-800',
    badgeBorder: 'border-sky-200',
  },
  'Pembagian Rapor': {
    swatch: 'bg-indigo-600',
    cellBg: 'bg-indigo-100',
    cellText: 'text-indigo-950',
    cellBorder: 'border-indigo-300',
    badgeBg: 'bg-indigo-50',
    badgeText: 'text-indigo-800',
    badgeBorder: 'border-indigo-200',
  },
  'Libur Semester': {
    swatch: 'bg-purple-600',
    cellBg: 'bg-purple-100',
    cellText: 'text-purple-950',
    cellBorder: 'border-purple-300',
    badgeBg: 'bg-purple-50',
    badgeText: 'text-purple-800',
    badgeBorder: 'border-purple-200',
  },
};

export function parseAcademicYears(yearStr: string): { startYear: number; endYear: number } {
  const match = yearStr.match(/(\d{4})\s*[/\-]\s*(\d{4})/);
  if (match) {
    const startYear = Number(match[1]);
    const endYear = Number(match[2]);
    if (startYear >= 2000 && endYear >= startYear) {
      return { startYear, endYear };
    }
  }
  const single = yearStr.match(/(\d{4})/);
  const base = single ? Number(single[1]) : 2026;
  return { startYear: base, endYear: base + 1 };
}

export function toIsoDate(year: number, monthIndex0: number, day: number): string {
  const m = String(monthIndex0 + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca file dari perangkat.'));
    reader.readAsDataURL(file);
  });
}

export function csvCell(val: string): string {
  const safe = val.replace(/"/g, '""');
  return `"${safe}"`;
}
