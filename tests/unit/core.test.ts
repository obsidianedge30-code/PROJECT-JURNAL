import { describe, expect, test } from 'bun:test';
import {
  clampNum,
  clampStr,
  formatIndonesianDate,
  generateSafeId,
  getTodayIsoDate,
} from '../../src/lib/validation';
import {
  buildChapterSubMaterialPlan,
  compareCurriculumOrder,
  parseChapterSubMaterials,
  resolveNextSubMaterialTopic,
} from '../../src/lib/curriculumHelpers';
import type { CurriculumItem, Textbook } from '../../src/types/pai';

function curriculumItem(overrides: Partial<CurriculumItem> = {}): CurriculumItem {
  return {
    id: 'chapter-1',
    ownerId: 'teacher-1',
    subject: 'Pendidikan Agama Islam',
    gradeLevel: '7',
    semester: 'Ganjil',
    elementPai: 'Akhlak',
    kdCode: '1.2',
    topicTitle: 'Kejujuran',
    competencyBasic: 'Memahami pentingnya kejujuran',
    indicators: 'Menjelaskan arti jujur\nMemberi contoh perilaku jujur',
    subMaterials: '1. Pengertian jujur\n2. Contoh perilaku jujur',
    allocationJp: 4,
    ...overrides,
  };
}

describe('validation helpers', () => {
  test('clampStr trims whitespace and limits text length', () => {
    expect(clampStr('  jurnal mengajar  ', 14)).toBe('jurnal mengaja');
  });

  test('clampNum handles invalid values and boundaries', () => {
    expect(clampNum(Number.NaN, 0, 100)).toBe(0);
    expect(clampNum(-10, 0, 100)).toBe(0);
    expect(clampNum(125, 0, 100)).toBe(100);
    expect(clampNum(75, 0, 100)).toBe(75);
  });

  test('generateSafeId removes unsafe prefix characters', () => {
    const id = generateSafeId(' jurnal siswa! ');
    expect(id).toMatch(/^jurnalsiswa_[a-z0-9]+_[a-z0-9]{12}$/);
  });

  test('formats Indonesian dates and preserves invalid input', () => {
    expect(formatIndonesianDate('2026-12-23')).toBe('23 Desember 2026');
    expect(formatIndonesianDate('not-a-date')).toBe('not-a-date');
    expect(getTodayIsoDate()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('curriculum helpers', () => {
  test('parses numbered sub-materials in their original order', () => {
    expect(parseChapterSubMaterials(curriculumItem())).toEqual([
      'Pengertian jujur',
      'Contoh perilaku jujur',
    ]);
  });

  test('falls back to indicators and then generated meetings', () => {
    expect(
      parseChapterSubMaterials(curriculumItem({ subMaterials: '', indicators: 'Indikator pertama\nIndikator kedua' })),
    ).toEqual(['Indikator pertama', 'Indikator kedua']);

    expect(
      parseChapterSubMaterials(
        curriculumItem({ subMaterials: '', indicators: '', allocationJp: 6, topicTitle: 'Zakat' }),
      ),
    ).toEqual([
      'Pemahaman Dasar: Zakat',
      'Pendalaman Materi (2): Zakat',
      'Evaluasi & Praktik: Zakat',
    ]);
  });

  test('sorts chapters by grade, semester, and numeric competency code', () => {
    const chapters = [
      curriculumItem({ id: 'bab-10', kdCode: '2.10', semester: 'Genap' }),
      curriculumItem({ id: 'bab-2', kdCode: '1.2' }),
      curriculumItem({ id: 'bab-1', kdCode: '1.10' }),
    ];

    expect([...chapters].sort(compareCurriculumOrder).map((item) => item.id)).toEqual([
      'bab-2',
      'bab-1',
      'bab-10',
    ]);
  });

  test('builds a meeting plan with indicators and textbook reference', () => {
    const book: Textbook = {
      id: 'book-1',
      ownerId: 'teacher-1',
      title: 'Buku PAI Kelas 7',
      fileName: 'pai.pdf',
      subject: 'Pendidikan Agama Islam',
      gradeLevel: '7',
      chapterCount: 10,
      fileSizeBytes: 1024,
    };
    const plan = buildChapterSubMaterialPlan(curriculumItem({ pageRange: '10-12' }), book);

    expect(plan).toHaveLength(2);
    expect(plan[0]?.index).toBe(1);
    expect(plan[0]?.fullTopic).toContain('1.2: Pengertian jujur');
    expect(plan[0]?.activityHint).toContain('Rujukan: Buku PAI Kelas 7 (10-12).');
  });

  test('resolves the next sub-material or next chapter', () => {
    const current = curriculumItem();
    const next = curriculumItem({
      id: 'chapter-2',
      kdCode: '1.3',
      topicTitle: 'Amanah',
      subMaterials: 'Makna amanah',
    });

    expect(resolveNextSubMaterialTopic([current, next], current, 0)).toBe('1.2 — Contoh perilaku jujur');
    expect(resolveNextSubMaterialTopic([current, next], current, 1)).toBe('1.3: Makna amanah');
    expect(resolveNextSubMaterialTopic([current], current, 1)).toBe('Evaluasi / Penguatan 1.2');
  });
});
