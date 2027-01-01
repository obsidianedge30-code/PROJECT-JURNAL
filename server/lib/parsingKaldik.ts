import { KALDIK_CATEGORIES } from '../config.ts';
import type { KaldikCategory, ParsedKaldikEvent, ParsedKaldikPayload } from '../config.ts';

export function isIsoDate(val: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function normalizeSemester(raw: string | undefined, startDate: string): 'Ganjil' | 'Genap' {
  if (raw === 'Ganjil' || raw === 'Genap') return raw;
  const month = Number(startDate.slice(5, 7));
  return month >= 7 ? 'Ganjil' : 'Genap';
}

export function normalizeCategory(raw: string | undefined): KaldikCategory {
  if (raw && (KALDIK_CATEGORIES as readonly string[]).includes(raw)) {
    return raw as KaldikCategory;
  }
  const lower = (raw || '').toLowerCase();
  if (lower.includes('libur semester') || lower.includes('akhir tahun')) return 'Libur Semester';
  if (lower.includes('libur') || lower.includes('cuti')) return 'Hari Libur';
  if (lower.includes('rapor') || lower.includes('lhb')) return 'Pembagian Rapor';
  if (
    lower.includes('ujian') ||
    lower.includes('asesmen') ||
    lower.includes('pts') ||
    lower.includes('pas') ||
    lower.includes('sas') ||
    lower.includes('sts') ||
    lower.includes('anbk') ||
    lower.includes('sumatif')
  ) {
    return 'Ujian / Asesmen';
  }
  if (lower.includes('efektif') || lower.includes('hari pertama') || lower.includes('awal masuk')) {
    return 'Hari Efektif';
  }
  return 'Kegiatan Sekolah';
}

export function sanitizeParsedResult(raw: Partial<ParsedKaldikPayload>, yearHint: string): ParsedKaldikPayload {
  const safeAcademicYear = String(raw.academicYear || yearHint || '2026/2027')
    .trim()
    .slice(0, 20);
  const safeSourceTitle = String(raw.sourceTitle || 'Kalender Pendidikan')
    .trim()
    .slice(0, 140);
  const safeSummary = String(raw.summary || '').trim().slice(0, 600);

  const rawEvents = Array.isArray(raw.events) ? raw.events : [];
  const cleanEvents: ParsedKaldikEvent[] = [];

  for (const item of rawEvents) {
    if (!item || typeof item !== 'object') continue;
    const title = String(item.title || '').replace(/\s+/g, ' ').trim().slice(0, 140);
    let startDate = String(item.startDate || '').trim().slice(0, 10);
    let endDate = String(item.endDate || startDate).trim().slice(0, 10);

    if (!title || !isIsoDate(startDate)) continue;
    if (!isIsoDate(endDate)) endDate = startDate;
    if (endDate < startDate) {
      const tmp = startDate;
      startDate = endDate;
      endDate = tmp;
    }

    const category = normalizeCategory(item.category);
    const semester = normalizeSemester(item.semester, startDate);
    const notes = String(item.notes || '').replace(/\s+/g, ' ').trim().slice(0, 300);

    cleanEvents.push({
      title,
      startDate,
      endDate,
      category,
      semester,
      notes,
    });
    if (cleanEvents.length >= 250) break;
  }

  cleanEvents.sort(
    (a, b) => a.startDate.localeCompare(b.startDate) || a.title.localeCompare(b.title)
  );

  return {
    academicYear: safeAcademicYear || '2026/2027',
    sourceTitle: safeSourceTitle || 'Kalender Pendidikan',
    summary: safeSummary,
    events: cleanEvents,
  };
}

