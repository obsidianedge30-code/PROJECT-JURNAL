import type { ElementPai } from './base';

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
