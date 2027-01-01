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
