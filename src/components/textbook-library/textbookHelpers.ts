import type { ElementPai, Textbook } from '../../types/pai';

export type BookFeedback = {
  type: 'success' | 'error';
  message: string;
  book?: Textbook;
};

export interface ParsedBookChapterLkpd {
  lkpdTitle?: string;
  learningObjectives?: string;
  toolsAndMaterials?: string;
  workSteps?: string;
  activitiesAndQuestions?: string;
  assessmentRubric?: string;
  estimatedMinutes?: number;
}

export interface ParsedBookChapterModul {
  moduleTitle?: string;
  phase?: string;
  meetingCount?: number;
  kompetensiAwal?: string;
  profilPelajar?: string;
  saranaPrasarana?: string;
  targetPesertaDidik?: string;
  modelPembelajaran?: string;
  capaianPembelajaran?: string;
  tujuanPembelajaran?: string;
  pemahamanBermakna?: string;
  pertanyaanPemantik?: string;
  kegiatanPembelajaran?: string;
  asesmen?: string;
  pengayaanRemedial?: string;
  refleksi?: string;
  bahanBacaan?: string;
  glosarium?: string;
  daftarPustaka?: string;
}

export interface ParsedBookChapterResponse {
  kdCode?: string;
  topicTitle: string;
  semester: 'Ganjil' | 'Genap';
  elementPai: ElementPai;
  competencyBasic: string;
  indicators: string;
  subMaterials?: string;
  pageRange?: string;
  allocationJp: number;
  lkpd?: ParsedBookChapterLkpd;
  modulAjar?: ParsedBookChapterModul;
}

export interface UploadTextbookApiResponse {
  bookTitle: string;
  authorOrPublisher?: string;
  detectedGradeLevel: '7' | '8' | '9';
  detectedSubject?: string;
  bookSummary?: string;
  fileSizeBytes: number;
  chapters: ParsedBookChapterResponse[];
  error?: string;
}

export const MAX_FILE_BYTES = 45 * 1024 * 1024;
export const CHUNK_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB aman dari batas body proxy
export const ACCEPTED_BOOK_EXTENSIONS =
  '.pdf,.png,.jpg,.jpeg,.webp,.gif,.bmp,.docx,.xlsx,.xlsm,.pptx,.txt,.csv,.tsv,.md,.html,.htm';

export function isSupportedBookFile(file: File): boolean {
  const name = file.name.toLowerCase();
  const type = (file.type || '').toLowerCase();
  if (
    type === 'application/pdf' ||
    type.startsWith('image/') ||
    type.startsWith('text/') ||
    type.includes('wordprocessingml') ||
    type.includes('spreadsheetml') ||
    type.includes('presentationml')
  ) {
    return true;
  }
  return /\.(pdf|png|jpe?g|webp|gif|bmp|docx|xlsx|xlsm|pptx|txt|csv|tsv|md|html?)$/i.test(name);
}

export function isPdfDocument(file: File): boolean {
  return file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export async function parseResponseSafely<T>(response: Response): Promise<T & { error?: string }> {
  const raw = await response.text();
  try {
    return (raw ? JSON.parse(raw) : {}) as T & { error?: string };
  } catch {
    return {
      error:
        response.status === 413
          ? 'Ukuran file terlalu besar untuk dikirim sekaligus.'
          : response.status === 504
            ? 'Waktu pemrosesan server habis saat membaca file. Silakan coba lagi.'
            : 'Server mengembalikan respons yang tidak dapat dibaca.',
    } as T & { error?: string };
  }
}

export async function uploadFileInChunks(
  file: File,
  bookId: string,
  token: string,
  onProgress?: (chunkNum: number, totalChunks: number) => void
): Promise<void> {
  const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE_BYTES));
  for (let i = 0; i < totalChunks; i += 1) {
    onProgress?.(i + 1, totalChunks);
    const start = i * CHUNK_SIZE_BYTES;
    const end = Math.min(file.size, start + CHUNK_SIZE_BYTES);
    const slice = file.slice(start, end);

    const res = await fetch('/api/textbooks/upload-chunk', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/octet-stream',
        'x-book-id': encodeURIComponent(bookId),
        'x-file-name': encodeURIComponent(file.name),
        'x-mime-type': encodeURIComponent(file.type || ''),
        'x-chunk-index': String(i),
        'x-total-chunks': String(totalChunks),
      },
      body: slice,
    });

    const data = await parseResponseSafely<{ ok?: boolean }>(res);
    if (!res.ok) {
      throw new Error(data.error || `Gagal mengunggah bagian ${i + 1} dari ${totalChunks}.`);
    }
  }
}
