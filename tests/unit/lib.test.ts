import { describe, expect, test } from 'bun:test';
import { buildCsvContent } from '../../src/lib/csvExport';
import {
  buildChapterSubMaterialPlan,
  compareCurriculumOrder,
  parseChapterSubMaterials,
  resolveNextSubMaterialTopic,
} from '../../src/lib/curriculumHelpers';
import { buildSingleModuleBodyHtml, sanitizeFileSlug } from '../../src/lib/modulExport';
import { getSubjectTheme } from '../../src/lib/subjectTheme';
import { FIELD_LIMITS, clampNum, clampStr, generateSafeId, formatIndonesianDate } from '../../src/lib/validation';
import type { CurriculumItem, ModulAjar, TeacherProfile } from '../../src/types/pai';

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

describe('validation helpers (edges)', () => {
  test('FIELD_LIMITS are positive integers aligned with firestore.rules', () => {
    for (const value of Object.values(FIELD_LIMITS)) {
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThan(0);
    }
    expect(FIELD_LIMITS.studentName).toBe(120);
    expect(FIELD_LIMITS.className).toBe(40);
    expect(FIELD_LIMITS.nis).toBe(30);
  });

  test('clampStr handles empty, blank, and zero-length inputs', () => {
    expect(clampStr('', 10)).toBe('');
    expect(clampStr('   ', 10)).toBe('');
    expect(clampStr('abc', 0)).toBe('');
    expect(clampStr('abc', 2)).toBe('ab');
  });

  test('clampNum falls back to min for non-finite values and keeps fractions', () => {
    expect(clampNum(Number.POSITIVE_INFINITY, 5, 100)).toBe(5);
    expect(clampNum(Number.NEGATIVE_INFINITY, 5, 100)).toBe(5);
    expect(clampNum(33.7, 0, 100)).toBe(33.7);
  });

  test('generateSafeId falls back to doc prefix and truncates long prefixes', () => {
    expect(generateSafeId('')).toMatch(/^doc_[a-z0-9]+_[a-z0-9]{12}$/);
    expect(generateSafeId('!!! ###')).toMatch(/^doc_[a-z0-9]+_[a-z0-9]{12}$/);
    expect(generateSafeId('a'.repeat(60))).toStartWith(`${'a'.repeat(20)}_`);
  });

  test('generateSafeId produces unique ids', () => {
    const ids = new Set(Array.from({ length: 200 }, () => generateSafeId('siswa')));
    expect(ids.size).toBe(200);
  });

  test('formatIndonesianDate formats month boundaries and rejects non-padded input', () => {
    expect(formatIndonesianDate('2026-01-05')).toBe('5 Januari 2026');
    expect(formatIndonesianDate('2026-12-31')).toBe('31 Desember 2026');
    expect(formatIndonesianDate('2026-1-05')).toBe('2026-1-05');
  });
});

describe('subject themes', () => {
  test('defaults to emerald without a subject or for unknown subjects', () => {
    expect(getSubjectTheme(undefined, ['PAI']).key).toBe('emerald');
    expect(getSubjectTheme('Bahasa Inggris', ['PAI']).key).toBe('emerald');
  });

  test('maps subjects by list index and wraps around the palette', () => {
    const subjects = ['PAI', 'Matematika', 'Bahasa Indonesia', 'IPA', 'IPS'];
    expect(getSubjectTheme('Matematika', subjects).key).toBe('indigo');
    expect(getSubjectTheme('Bahasa Indonesia', subjects).key).toBe('amber');
    expect(getSubjectTheme('IPA', subjects).key).toBe('rose');
    expect(getSubjectTheme('IPS', subjects).key).toBe('emerald');
  });

  test("detects Al-Qur'an subjects but excludes Budi Pekerti", () => {
    expect(getSubjectTheme("Al-Qur'an dan Hadis", ['PAI']).key).toBe('indigo');
    expect(getSubjectTheme("Al-Qur'an dan Budi Pekerti", ['PAI']).key).toBe('emerald');
  });

  test('every palette entry has complete, non-empty classes', () => {
    for (const key of ['PAI', 'Matematika', 'Bahasa Indonesia', 'IPA']) {
      const theme = getSubjectTheme(key, ['PAI', 'Matematika', 'Bahasa Indonesia', 'IPA']);
      for (const value of Object.values(theme)) {
        expect(typeof value).toBe('string');
        expect((value as string).length).toBeGreaterThan(0);
      }
    }
  });
});

describe('curriculum helpers (edges)', () => {
  test('strips bullets, dashes, numbering, and pertemuan prefixes', () => {
    const item = curriculumItem({
      subMaterials: '- Pengertian\n• Contoh\nPertemuan 3: Praktik\n\n4. Refleksi',
    });
    expect(parseChapterSubMaterials(item)).toEqual(['Pengertian', 'Contoh', 'Praktik', 'Refleksi']);
  });

  test('single-meeting and clamped-meeting fallbacks from allocationJp', () => {
    expect(parseChapterSubMaterials(curriculumItem({ subMaterials: '', indicators: '', allocationJp: 2 }))).toEqual([
      'Kejujuran',
    ]);
    const sixMeetings = parseChapterSubMaterials(
      curriculumItem({ subMaterials: '', indicators: '', allocationJp: 20 }),
    );
    expect(sixMeetings).toHaveLength(6);
    expect(sixMeetings[0]).toBe('Pemahaman Dasar: Kejujuran');
    expect(sixMeetings[5]).toBe('Evaluasi & Praktik: Kejujuran');
  });

  test('comparator prioritizes grade, then semester, then coded chapters, then title', () => {
    const byGrade = [
      curriculumItem({ id: 'g8', gradeLevel: '8', kdCode: '1.1' }),
      curriculumItem({ id: 'g7', gradeLevel: '7', kdCode: '9.9' }),
    ];
    expect([...byGrade].sort(compareCurriculumOrder).map((i) => i.id)).toEqual(['g7', 'g8']);

    const bySemester = [
      curriculumItem({ id: 'genap', kdCode: '1.1', semester: 'Genap' }),
      curriculumItem({ id: 'ganjil', kdCode: '9.9', semester: 'Ganjil' }),
    ];
    expect([...bySemester].sort(compareCurriculumOrder).map((i) => i.id)).toEqual(['ganjil', 'genap']);

    const codedVsUncoded = [
      curriculumItem({ id: 'uncoded', kdCode: '' }),
      curriculumItem({ id: 'coded', kdCode: '1.2' }),
    ];
    expect([...codedVsUncoded].sort(compareCurriculumOrder).map((i) => i.id)).toEqual(['coded', 'uncoded']);

    const byTitle = [
      curriculumItem({ id: 'zakat', topicTitle: 'Zakat' }),
      curriculumItem({ id: 'akidah', topicTitle: 'Akidah' }),
    ];
    expect([...byTitle].sort(compareCurriculumOrder).map((i) => i.id)).toEqual(['akidah', 'zakat']);
  });

  test('plan annotates topics and book/page references in activity hints', () => {
    const noBook = buildChapterSubMaterialPlan(curriculumItem());
    expect(noBook[0]?.fullTopic).toBe('1.2: Pengertian jujur (Kejujuran)');
    expect(noBook[0]?.activityHint).toContain('3. Diskusi, praktik, & penguatan karakter.');

    const pageOnly = buildChapterSubMaterialPlan(curriculumItem({ pageRange: '10-12' }));
    expect(pageOnly[0]?.activityHint).toContain('3. Pendalaman bacaan — Rujukan halaman buku: 10-12.');
  });

  test('next-topic resolution handles negative index and unknown chapter', () => {
    const current = curriculumItem();
    const next = curriculumItem({
      id: 'chapter-2',
      kdCode: '1.3',
      topicTitle: 'Amanah',
      subMaterials: 'Makna amanah',
    });
    expect(resolveNextSubMaterialTopic([current, next], current, -1)).toBe('1.3: Makna amanah');
    expect(resolveNextSubMaterialTopic([next], current, 99)).toBe('Evaluasi / Penguatan 1.2');
    expect(resolveNextSubMaterialTopic([curriculumItem({ kdCode: '' })], curriculumItem({ kdCode: '' }), 99)).toBe(
      'Evaluasi / Penguatan Kejujuran',
    );
  });
});

describe('csv export content', () => {
  test('escapes commas, quotes, and newlines with BOM + CRLF', () => {
    const csv = buildCsvContent(
      ['Name', 'Score'],
      [
        ['Ahmad', 90],
        ['Say "Hi", Jr', 75],
        ['Line1\nLine2', 60],
      ],
    );
    expect(csv).toBe('\uFEFFName,Score\r\nAhmad,90\r\n"Say ""Hi"", Jr",75\r\n"Line1\nLine2",60');
  });

  test('header-only and zero cells', () => {
    expect(buildCsvContent(['A', 'B'], [])).toBe('\uFEFFA,B');
    expect(buildCsvContent(['A'], [[0]])).toBe('\uFEFFA\r\n0');
  });
});

describe('modul export html', () => {
  const modul = (overrides: Partial<ModulAjar> = {}): ModulAjar => ({
    id: 'modul-1',
    ownerId: 'teacher-1',
    subject: 'Pendidikan Agama Islam',
    gradeLevel: '7',
    semester: 'Ganjil',
    elementPai: 'Akhlak',
    kdCode: '1.2',
    topicTitle: 'Kejujuran',
    moduleTitle: 'Modul Kejujuran',
    phase: 'D',
    allocationJp: 4,
    meetingCount: 2,
    kompetensiAwal: '',
    profilPelajar: '',
    saranaPrasarana: '',
    targetPesertaDidik: '',
    modelPembelajaran: '',
    capaianPembelajaran: '',
    tujuanPembelajaran: '',
    pemahamanBermakna: '',
    pertanyaanPemantik: '',
    kegiatanPembelajaran: '',
    asesmen: '',
    pengayaanRemedial: '',
    refleksi: '',
    bahanBacaan: '',
    glosarium: '',
    daftarPustaka: '',
    ...overrides,
  });

  const profile: TeacherProfile = {
    id: 'profile-1',
    ownerId: 'teacher-1',
    name: 'Guru PAI',
    nip: '197001011990011001',
    schoolName: 'SMPN 1 Pangkalan Bun',
    academicYear: '2026/2027',
    semester: 'Ganjil',
    kktp: 75,
  };

  test('renders header with fallback identity when profile is null', () => {
    const html = buildSingleModuleBodyHtml(modul(), null);
    expect(html).toContain('MODUL AJAR — PENDIDIKAN AGAMA ISLAM');
    expect(html).toContain('VII');
    expect(html).toContain('SMP Negeri / Swasta');
  });

  test('uses profile identity and NIP when provided', () => {
    const html = buildSingleModuleBodyHtml(modul(), profile);
    expect(html).toContain('SMPN 1 Pangkalan Bun');
    expect(html).toContain('NIP. 197001011990011001');
  });

  test('escapes HTML in user-controlled fields', () => {
    const html = buildSingleModuleBodyHtml(modul({ moduleTitle: 'Modul <script>alert(1)</script>' }), null);
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain('<script>alert(1)');
  });

  test('sanitizes file slugs and caps length at 60', () => {
    expect(sanitizeFileSlug('Modul Ajar: Akhlak (Kelas 7)!')).toBe('Modul_Ajar_Akhlak_Kelas_7');
    expect(sanitizeFileSlug('')).toBe('modul-ajar');
    expect(sanitizeFileSlug('a'.repeat(100))).toHaveLength(60);
  });
});
