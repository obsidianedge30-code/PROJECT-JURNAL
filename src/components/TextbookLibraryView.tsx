import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  ExternalLink,
  FileText,
  FolderOpen,
  Layers,
  Library,
  Loader2,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  deleteTextbookAndChapters,
  saveCurriculumItemsBulk,
  saveLkpdsBulk,
  saveModulAjarsBulk,
  saveTextbook,
} from '../lib/firestoreService';
import {
  closePdfDocument,
  extractPdfMetadataAndText,
  openPdfDocumentFromBlob,
  type PdfPageImage,
} from '../lib/pdfClient';
import {
  deletePdfFromLocalCache,
  getPdfFromLocalCache,
  savePdfToLocalCache,
} from '../lib/pdfLocalCache';
import { getSubjectTheme } from '../lib/subjectTheme';
import { generateSafeId } from '../lib/validation';
import {
  subjectUsesPaiElements,
  type CurriculumItem,
  type ElementPai,
  type LkpdWorksheet,
  type ModulAjar,
  type TeacherProfile,
  type Textbook,
} from '../types/pai';
import { PdfBookReaderModal } from './PdfBookReaderModal';

interface TextbookLibraryViewProps {
  uid: string;
  profile: TeacherProfile | null;
  subjects: string[];
  textbooks: Textbook[];
  curriculumItems: CurriculumItem[];
  lkpds: LkpdWorksheet[];
  modulAjars: ModulAjar[];
  onRefreshAll: () => Promise<void>;
  onNavigateToMateri: () => void;
  onNavigateToLkpd: (options?: { bookId?: string; lkpdId?: string }) => void;
  onNavigateToModul: (options?: { bookId?: string; modulId?: string }) => void;
  onUseInJournal: (item: CurriculumItem) => void;
}

interface ParsedBookChapterLkpd {
  lkpdTitle?: string;
  learningObjectives?: string;
  toolsAndMaterials?: string;
  workSteps?: string;
  activitiesAndQuestions?: string;
  assessmentRubric?: string;
  estimatedMinutes?: number;
}

interface ParsedBookChapterModul {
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

interface ParsedBookChapterResponse {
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

interface UploadTextbookApiResponse {
  bookTitle: string;
  authorOrPublisher?: string;
  detectedGradeLevel: '7' | '8' | '9';
  detectedSubject?: string;
  bookSummary?: string;
  fileSizeBytes: number;
  chapters: ParsedBookChapterResponse[];
  error?: string;
}

const MAX_FILE_BYTES = 45 * 1024 * 1024;
const CHUNK_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB aman dari batas body proxy
const ACCEPTED_BOOK_EXTENSIONS =
  '.pdf,.png,.jpg,.jpeg,.webp,.gif,.bmp,.docx,.xlsx,.xlsm,.pptx,.txt,.csv,.tsv,.md,.html,.htm';

function isSupportedBookFile(file: File): boolean {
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

function isPdfDocument(file: File): boolean {
  return file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function parseResponseSafely<T>(response: Response): Promise<T & { error?: string }> {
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

async function uploadFileInChunks(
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

export function TextbookLibraryView({
  uid,
  subjects,
  textbooks,
  curriculumItems,
  lkpds,
  modulAjars,
  onRefreshAll,
  onNavigateToMateri,
  onNavigateToLkpd,
  onNavigateToModul,
  onUseInJournal,
}: TextbookLibraryViewProps) {
  const [uploadSubject, setUploadSubject] = useState<string>(subjects[0] || '');
  const [uploadGrade, setUploadGrade] = useState<'auto' | '7' | '8' | '9'>('auto');
  const [uploading, setUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState<string>('');
  const [isDragActive, setIsDragActive] = useState(false);

  const [filterSubject, setFilterSubject] = useState<string>('all');
  const [filterGrade, setFilterGrade] = useState<'all' | '7' | '8' | '9'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [expandedBookIds, setExpandedBookIds] = useState<Record<string, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
    book?: Textbook;
  } | null>(null);

  // Embedded Reader state
  const [readerBook, setReaderBook] = useState<Textbook | null>(null);
  const [readerBlob, setReaderBlob] = useState<Blob | null>(null);
  const [readerUrl, setReaderUrl] = useState<string | null>(null);
  const [readerLoading, setReaderLoading] = useState(false);
  const [readerMissingFile, setReaderMissingFile] = useState(false);
  const [readerError, setReaderError] = useState<string | null>(null);
  const [reattachingBookId, setReattachingBookId] = useState<string | null>(null);

  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const reattachInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingReattachBook, setPendingReattachBook] = useState<Textbook | null>(null);

  useEffect(() => {
    if (subjects.length > 0 && !subjects.includes(uploadSubject)) {
      setUploadSubject(subjects[0]);
    }
  }, [subjects, uploadSubject]);

  useEffect(() => {
    return () => {
      if (readerUrl) {
        URL.revokeObjectURL(readerUrl);
      }
    };
  }, [readerUrl]);

  const chaptersByBookId = useMemo(() => {
    const map = new Map<string, CurriculumItem[]>();
    curriculumItems.forEach((item) => {
      if (!item.bookId) return;
      const list = map.get(item.bookId) || [];
      list.push(item);
      map.set(item.bookId, list);
    });
    return map;
  }, [curriculumItems]);

  const lkpdsByBookId = useMemo(() => {
    const map = new Map<string, LkpdWorksheet[]>();
    lkpds.forEach((lkpd) => {
      if (!lkpd.bookId) return;
      const list = map.get(lkpd.bookId) || [];
      list.push(lkpd);
      map.set(lkpd.bookId, list);
    });
    return map;
  }, [lkpds]);

  const modulsByBookId = useMemo(() => {
    const map = new Map<string, ModulAjar[]>();
    modulAjars.forEach((mod) => {
      if (!mod.bookId) return;
      const list = map.get(mod.bookId) || [];
      list.push(mod);
      map.set(mod.bookId, list);
    });
    return map;
  }, [modulAjars]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return textbooks.filter((book) => {
      if (filterSubject !== 'all' && book.subject !== filterSubject) return false;
      if (filterGrade !== 'all' && book.gradeLevel !== filterGrade) return false;
      if (q) {
        const chaptersText = (chaptersByBookId.get(book.id) || [])
          .map((c) => `${c.kdCode || ''} ${c.topicTitle}`)
          .join(' ');
        const hay = `${book.title} ${book.authorOrPublisher || ''} ${book.summary || ''} ${book.fileName} ${chaptersText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [textbooks, filterSubject, filterGrade, searchQuery, chaptersByBookId]);

  const closeReader = () => {
    if (readerUrl) {
      URL.revokeObjectURL(readerUrl);
    }
    setReaderBook(null);
    setReaderBlob(null);
    setReaderUrl(null);
    setReaderLoading(false);
    setReaderMissingFile(false);
    setReaderError(null);
  };

  const openBookReader = async (book: Textbook) => {
    if (readerUrl) {
      URL.revokeObjectURL(readerUrl);
      setReaderUrl(null);
    }
    setReaderBook(book);
    setReaderBlob(null);
    setReaderLoading(true);
    setReaderMissingFile(false);
    setReaderError(null);

    try {
      const cachedBlob = await getPdfFromLocalCache(book.id);
      if (cachedBlob) {
        setReaderBlob(cachedBlob);
        setReaderUrl(URL.createObjectURL(cachedBlob));
        setReaderLoading(false);
        return;
      }

      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        setReaderError('Sesi masuk tidak ditemukan. Silakan masuk ulang untuk membuka dokumen.');
        setReaderLoading(false);
        return;
      }

      const res = await fetch(`/api/textbooks/${encodeURIComponent(book.id)}/file`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 404) {
        setReaderMissingFile(true);
        setReaderLoading(false);
        return;
      }

      if (!res.ok) {
        const errData = await parseResponseSafely<{ error?: string }>(res);
        setReaderError(errData.error || 'Gagal memuat file bahan ajar.');
        setReaderLoading(false);
        return;
      }

      const blob = await res.blob();
      await savePdfToLocalCache(book.id, blob);
      setReaderBlob(blob);
      setReaderUrl(URL.createObjectURL(blob));
    } catch {
      setReaderError('Terjadi kendala saat membuka file bahan ajar.');
    } finally {
      setReaderLoading(false);
    }
  };

  const handleUploadBookFile = async (file: File) => {
    if (uploading) return;
    setFeedback(null);

    if (!isSupportedBookFile(file)) {
      setFeedback({
        type: 'error',
        message:
          'Format file belum didukung. Gunakan PDF, foto/scan (PNG/JPG/WEBP), Word (.docx), Excel (.xlsx), PowerPoint (.pptx), CSV, HTML, atau TXT.',
      });
      return;
    }

    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      setFeedback({
        type: 'error',
        message: 'Ukuran file bahan ajar harus antara 1 byte hingga 45 MB.',
      });
      return;
    }

    const token = await auth.currentUser?.getIdToken();
    if (!token) {
      setFeedback({
        type: 'error',
        message: 'Sesi login tidak aktif. Silakan masuk ulang terlebih dahulu.',
      });
      return;
    }

    const resolvedSubject = uploadSubject || subjects[0] || "Pendidikan Al-Qur'an dan Budi Pekerti";
    const bookId = generateSafeId('bk');
    const isPdf = isPdfDocument(file);

    setUploading(true);
    setUploadStage(
      isPdf
        ? 'Memeriksa struktur halaman & daftar isi PDF secara menyeluruh...'
        : `Mempersiapkan dokumen "${file.name}"...`
    );

    try {
      let numPages: number | undefined;
      let outlineTitles: string[] = [];
      let extractedTextFallback = '';
      let pageImages: PdfPageImage[] = [];

      if (isPdf) {
        const clientMeta = await extractPdfMetadataAndText(file, 150000, 16);
        numPages = clientMeta.numPages;
        outlineTitles = clientMeta.outlineTitles;
        extractedTextFallback = clientMeta.extractedText;
        pageImages = clientMeta.pageImages;
      }

      // 2. Unggah file secara bertahap (aman dari batas ukuran body server/proxy)
      await uploadFileInChunks(file, bookId, token, (part, total) => {
        setUploadStage(
          total > 1
            ? `Mengunggah dokumen (bagian ${part} dari ${total})...`
            : 'Mengunggah dokumen ke server...'
        );
      });

      // 3. Analisis seluruh bab/materi buku + susun LKPD & Modul Ajar otomatis di server
      setUploadStage(
        isPdf && numPages
          ? `Membaca ${numPages} halaman, mengekstrak Materi, KD, IPK, LKPD & Modul Ajar per bab...`
          : 'Membaca isi dokumen dengan cermat, menyusun Materi/KD/IPK, LKPD & Modul Ajar...'
      );

      const response = await fetch('/api/textbooks/analyze', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bookId,
          fileName: file.name,
          mimeType: file.type || '',
          subject: resolvedSubject,
          gradeLevel: uploadGrade,
          numPages,
          outlineTitles,
          extractedTextFallback,
          pageImages,
        }),
      });

      const payload = await parseResponseSafely<UploadTextbookApiResponse>(response);
      if (!response.ok || !Array.isArray(payload.chapters)) {
        throw new Error(
          payload.error ||
            'Gagal membaca dokumen bahan ajar. Pastikan file tidak rusak atau terkunci kata sandi.'
        );
      }

      setUploadStage('Menyimpan file, daftar Materi/KD/IPK, LKPD & Modul Ajar ke database...');

      const detectedGrade: '7' | '8' | '9' =
        uploadGrade !== 'auto'
          ? uploadGrade
          : payload.detectedGradeLevel === '8' || payload.detectedGradeLevel === '9'
            ? payload.detectedGradeLevel
            : '7';

      const usesElements = subjectUsesPaiElements(resolvedSubject);

      const chapterItems: Omit<CurriculumItem, 'id' | 'ownerId'>[] = payload.chapters.map((ch) => ({
        subject: resolvedSubject,
        gradeLevel: detectedGrade,
        semester: ch.semester === 'Genap' ? 'Genap' : 'Ganjil',
        elementPai: usesElements
          ? ch.elementPai === 'Umum'
            ? "Al-Qur'an dan Hadis"
            : ch.elementPai
          : 'Umum',
        kdCode: ch.kdCode || '',
        topicTitle: ch.topicTitle,
        competencyBasic: ch.competencyBasic,
        indicators: ch.indicators,
        subMaterials: ch.subMaterials || '',
        allocationJp: ch.allocationJp || 6,
        bookId,
        pageRange: ch.pageRange || '',
      }));

      const bookPayload: Omit<Textbook, 'id' | 'ownerId'> = {
        title: payload.bookTitle || file.name.replace(/\.[a-z0-9]{1,8}$/i, ''),
        fileName: file.name,
        subject: resolvedSubject,
        gradeLevel: detectedGrade,
        authorOrPublisher: payload.authorOrPublisher || '',
        summary: payload.bookSummary || '',
        chapterCount: chapterItems.length,
        fileSizeBytes: payload.fileSizeBytes || file.size,
      };

      await savePdfToLocalCache(bookId, file);
      await saveTextbook(uid, bookId, bookPayload);
      const createdCurriculumIds = await saveCurriculumItemsBulk(uid, chapterItems);

      const lkpdPayloads: Omit<LkpdWorksheet, 'id' | 'ownerId'>[] = payload.chapters.map(
        (ch, idx) => {
          const item = chapterItems[idx];
          const draft = ch.lkpd;
          return {
            subject: item.subject,
            gradeLevel: item.gradeLevel,
            semester: item.semester,
            elementPai: item.elementPai,
            kdCode: item.kdCode || '',
            topicTitle: item.topicTitle,
            lkpdTitle: draft?.lkpdTitle || `LKPD: ${item.topicTitle}`,
            competencyBasic: item.competencyBasic,
            indicators: item.indicators,
            learningObjectives:
              draft?.learningObjectives ||
              `Peserta didik mampu memahami dan menerapkan materi ${item.topicTitle}.`,
            toolsAndMaterials:
              draft?.toolsAndMaterials || '1. Buku Ajar & Al-Qur’an\n2. Alat tulis',
            workSteps:
              draft?.workSteps ||
              '1. Bacalah tujuan pembelajaran dan materi pokok dengan cermat.\n2. Kerjakan seluruh tugas dan pertanyaan pada LKPD ini secara mandiri atau berkelompok.',
            activitiesAndQuestions:
              draft?.activitiesAndQuestions ||
              `1. Jelaskan pokok pembahasan pada materi "${item.topicTitle}"!\n2. Tuliskan contoh penerapan materi ini dalam kehidupan sehari-hari!`,
            assessmentRubric:
              draft?.assessmentRubric ||
              'Ketepatan konsep (40%), analisis & contoh (35%), kerapian & sikap kerja (25%).',
            estimatedMinutes: draft?.estimatedMinutes || 60,
            bookId,
            curriculumItemId: createdCurriculumIds[idx] || '',
            pageRange: item.pageRange || '',
          };
        }
      );

      const gradeRoman = detectedGrade === '7' ? 'VII' : detectedGrade === '8' ? 'VIII' : 'IX';
      const modulPayloads: Omit<ModulAjar, 'id' | 'ownerId'>[] = payload.chapters.map(
        (ch, idx) => {
          const item = chapterItems[idx];
          const draft = ch.modulAjar;
          const fallbackMeetings = Math.max(1, Math.round((item.allocationJp || 4) / 2));
          return {
            subject: item.subject,
            gradeLevel: item.gradeLevel,
            semester: item.semester,
            elementPai: item.elementPai,
            kdCode: item.kdCode || '',
            topicTitle: item.topicTitle,
            moduleTitle:
              draft?.moduleTitle ||
              `Modul Ajar ${item.kdCode ? `${item.kdCode}: ` : ''}${item.topicTitle}`,
            phase: draft?.phase || `Fase D (Kelas ${gradeRoman})`,
            allocationJp: item.allocationJp || 6,
            meetingCount: draft?.meetingCount || fallbackMeetings,
            kompetensiAwal:
              draft?.kompetensiAwal ||
              `Peserta didik telah memiliki pengetahuan awal terkait pokok materi ${item.topicTitle}.`,
            profilPelajar:
              draft?.profilPelajar ||
              'Beriman, bertakwa kepada Tuhan Yang Maha Esa, dan berakhlak mulia; Bernalar kritis; Gotong royong; Mandiri.',
            saranaPrasarana:
              draft?.saranaPrasarana ||
              `Buku "${bookPayload.title}"${item.pageRange ? ` (${item.pageRange})` : ''}, Mushaf Al-Qur’an, papan tulis, dan LKPD.`,
            targetPesertaDidik:
              draft?.targetPesertaDidik || `Peserta didik reguler / tipikal Kelas ${gradeRoman} SMP.`,
            modelPembelajaran:
              draft?.modelPembelajaran || 'Discovery Learning & Cooperative Learning (Tatap Muka)',
            capaianPembelajaran: draft?.capaianPembelajaran || item.competencyBasic,
            tujuanPembelajaran: draft?.tujuanPembelajaran || item.indicators,
            pemahamanBermakna:
              draft?.pemahamanBermakna ||
              `Memahami ${item.topicTitle} menumbuhkan karakter religius dan akhlak mulia.`,
            pertanyaanPemantik:
              draft?.pertanyaanPemantik ||
              `1. Mengapa materi ${item.topicTitle} penting dipelajari?\n2. Bagaimana penerapannya di lingkungan sekolah?`,
            kegiatanPembelajaran:
              draft?.kegiatanPembelajaran ||
              `Pendahuluan: Doa, apersepsi, tujuan belajar.\nKegiatan Inti: Eksplorasi materi ${item.topicTitle} dari buku ajar${item.pageRange ? ` (${item.pageRange})` : ''}.\nPenutup: Refleksi & doa penutup.`,
            asesmen:
              draft?.asesmen ||
              'Asesmen Diagnostik (awal), Formatif (proses & LKPD), dan Sumatif (akhir bab).',
            pengayaanRemedial:
              draft?.pengayaanRemedial ||
              'Pengayaan bagi siswa melampaui KKTP dan Remedial bimbingan terarah bagi siswa di bawah KKTP.',
            refleksi:
              draft?.refleksi ||
              'Refleksi guru dan peserta didik setelah penyelesaian seluruh pertemuan.',
            bahanBacaan:
              draft?.bahanBacaan ||
              `Buku "${bookPayload.title}"${item.pageRange ? ` (${item.pageRange})` : ''}.`,
            glosarium:
              draft?.glosarium || `${item.topicTitle}: Tema pembelajaran utama pada bab ini.`,
            daftarPustaka:
              draft?.daftarPustaka ||
              `${bookPayload.title}. Kemendikbudristek RI & Al-Qur’an Terjemah Kemenag RI.`,
            bookId,
            curriculumItemId: createdCurriculumIds[idx] || '',
            pageRange: item.pageRange || '',
          };
        }
      );

      await Promise.all([
        saveLkpdsBulk(uid, lkpdPayloads),
        saveModulAjarsBulk(uid, modulPayloads),
      ]);
      await onRefreshAll();

      setExpandedBookIds((prev) => ({ ...prev, [bookId]: true }));
      const pagesNote = numPages ? ` (${numPages} halaman)` : '';
      setFeedback({
        type: 'success',
        message: `"${bookPayload.title}" berhasil dibaca${pagesNote}. ${chapterItems.length} bab masuk otomatis ke Materi, ${lkpdPayloads.length} LKPD, dan ${modulPayloads.length} Modul Ajar lengkap siap unduh telah dibuat.`,
        book: { id: bookId, ownerId: uid, ...bookPayload },
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Terjadi kendala saat mengunggah dan membaca dokumen.';
      setFeedback({ type: 'error', message: msg });
    } finally {
      setUploading(false);
      setUploadStage('');
      if (uploadInputRef.current) {
        uploadInputRef.current.value = '';
      }
    }
  };

  const triggerReattach = (book: Textbook) => {
    setPendingReattachBook(book);
    reattachInputRef.current?.click();
  };

  const handleReattachFileSelected = async (file: File) => {
    const target = pendingReattachBook;
    if (!target) return;
    if (!isSupportedBookFile(file)) {
      setFeedback({
        type: 'error',
        message: 'Format file lampiran belum didukung.',
      });
      return;
    }
    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      setFeedback({ type: 'error', message: 'Ukuran file maksimal 45 MB.' });
      return;
    }

    setReattachingBookId(target.id);
    try {
      if (isPdfDocument(file)) {
        const doc = await openPdfDocumentFromBlob(file);
        await closePdfDocument(doc);
      }

      await savePdfToLocalCache(target.id, file);
      const token = await auth.currentUser?.getIdToken();
      if (token) {
        await uploadFileInChunks(file, target.id, token).catch(() => undefined);
      }

      if (readerBook?.id === target.id) {
        if (readerUrl) URL.revokeObjectURL(readerUrl);
        setReaderBlob(file);
        setReaderUrl(URL.createObjectURL(file));
        setReaderMissingFile(false);
        setReaderError(null);
      }
      setFeedback({
        type: 'success',
        message: `File untuk "${target.title}" berhasil disimpan ke perangkat ini dan siap dibuka.`,
        book: target,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Gagal melampirkan file. Pastikan file tidak rusak atau terkunci sandi.',
      });
    } finally {
      setReattachingBookId(null);
      setPendingReattachBook(null);
      if (reattachInputRef.current) {
        reattachInputRef.current.value = '';
      }
    }
  };

  const handleDeleteBook = async (book: Textbook) => {
    if (deletingId) return;
    setDeletingId(book.id);
    setFeedback(null);
    try {
      await deleteTextbookAndChapters(uid, book.id);
      await deletePdfFromLocalCache(book.id);
      const token = await auth.currentUser?.getIdToken().catch(() => null);
      if (token) {
        await fetch(`/api/textbooks/${encodeURIComponent(book.id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => undefined);
      }
      if (readerBook?.id === book.id) {
        closeReader();
      }
      setConfirmDeleteId(null);
      await onRefreshAll();
      setFeedback({
        type: 'success',
        message: `Buku "${book.title}" beserta daftar bab terkait telah dihapus.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Gagal menghapus data buku ajar dari database.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const uploadTheme = getSubjectTheme(uploadSubject, subjects);
  const readerChapters = readerBook ? chaptersByBookId.get(readerBook.id) || [] : [];
  const readerTheme = readerBook ? getSubjectTheme(readerBook.subject, subjects) : uploadTheme;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Perpustakaan Buku &amp; Bahan Ajar</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Unggah buku PDF, Word, PowerPoint, Excel, foto scan, atau file teks. Sistem membaca seluruh bab ke Bank Materi, menyusun LKPD, serta membuat Modul Ajar lengkap siap unduh per bab.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => onNavigateToModul()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-800 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Buka Ruang Modul Ajar</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateToLkpd()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Lihat Semua LKPD</span>
          </button>
          <button
            type="button"
            onClick={onNavigateToMateri}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Lihat di Materi, KD &amp; IPK</span>
          </button>
        </div>
      </div>

      {/* Hidden inputs */}
      <input
        ref={uploadInputRef}
        type="file"
        accept={ACCEPTED_BOOK_EXTENSIONS}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleUploadBookFile(f);
        }}
      />
      <input
        ref={reattachInputRef}
        type="file"
        accept={ACCEPTED_BOOK_EXTENSIONS}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleReattachFileSelected(f);
        }}
      />

      {/* Upload & Auto-Read Card */}
      <section className={`bg-white border rounded-xl p-5 sm:p-6 space-y-5 ${uploadTheme.borderTint}`}>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 flex-1">
            <label className="block text-xs font-semibold text-slate-700">
              1. Pilih Mata Pelajaran Buku / Bahan Ajar
            </label>
            <div className="flex flex-wrap gap-2">
              {subjects.map((subj) => {
                const theme = getSubjectTheme(subj, subjects);
                const active = uploadSubject === subj;
                return (
                  <button
                    key={subj}
                    type="button"
                    disabled={uploading}
                    onClick={() => setUploadSubject(subj)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap disabled:opacity-60 ${
                      active ? theme.activeSegment : theme.inactiveSegment
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-xs shrink-0 ${active ? 'bg-white' : theme.swatchBg}`}
                      aria-hidden="true"
                    />
                    <span>{subj}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="w-full lg:w-56">
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              2. Jenjang Kelas Buku
            </label>
            <select
              value={uploadGrade}
              disabled={uploading}
              onChange={(e) => setUploadGrade(e.target.value as 'auto' | '7' | '8' | '9')}
              className="w-full px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-800 disabled:opacity-60"
            >
              <option value="auto">Deteksi Otomatis dari File</option>
              <option value="7">Kelas VII (7)</option>
              <option value="8">Kelas VIII (8)</option>
              <option value="9">Kelas IX (9)</option>
            </select>
          </div>
        </div>

        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!uploading) setIsDragActive(true);
          }}
          onDragLeave={() => setIsDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragActive(false);
            if (uploading) return;
            const file = e.dataTransfer.files?.[0];
            if (file) void handleUploadBookFile(file);
          }}
          className={`border-2 border-dashed rounded-xl p-6 sm:p-8 text-center transition-colors ${
            isDragActive
              ? `${uploadTheme.borderTint} ${uploadTheme.surfaceTint}`
              : 'border-slate-300 bg-slate-50/50 hover:bg-slate-50'
          }`}
        >
          {uploading ? (
            <div className="space-y-3 py-2">
              <Loader2 className={`w-8 h-8 animate-spin mx-auto ${uploadTheme.subTextAccent}`} />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900">
                  Sedang Membaca Dokumen Secara Cermat...
                </p>
                <p className="text-xs text-slate-600 max-w-lg mx-auto">{uploadStage}</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center mx-auto">
                <Upload className={`w-5 h-5 ${uploadTheme.subTextAccent}`} />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900">
                  Seret &amp; lepas file Buku atau Bahan Ajar di sini, atau pilih dari perangkat
                </p>
                <p className="text-xs text-slate-500 max-w-xl mx-auto">
                  Mendukung PDF (termasuk PDF hasil scan), Foto/Gambar (PNG/JPG/WEBP), Word (.docx), PowerPoint (.pptx), Excel (.xlsx), HTML, CSV, maupun TXT hingga 45 MB.
                </p>
              </div>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => uploadInputRef.current?.click()}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg transition-colors ${uploadTheme.solidButton}`}
                >
                  <Upload className="w-4 h-4" />
                  <span>Unggah &amp; Baca File Ajar</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <p className="text-sm">{feedback.message}</p>
          {feedback.type === 'success' && feedback.book && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void openBookReader(feedback.book!)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Buka File</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateToModul({ bookId: feedback.book!.id })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Buka Modul Ajar Buku Ini</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateToLkpd({ bookId: feedback.book!.id })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
              >
                <ClipboardList className="w-3.5 h-3.5" />
                <span>Buka LKPD Buku Ini</span>
              </button>
              <button
                type="button"
                onClick={onNavigateToMateri}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-emerald-200 text-emerald-800 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Buka Materi, KD &amp; IPK</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterSubject('all')}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              filterSubject === 'all'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Semua Mapel
          </button>
          {subjects.map((subj) => {
            const theme = getSubjectTheme(subj, subjects);
            const active = filterSubject === subj;
            return (
              <button
                key={subj}
                type="button"
                onClick={() => setFilterSubject(subj)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  active ? theme.activeSegment : theme.inactiveSegment
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-xs shrink-0 ${active ? 'bg-white' : theme.swatchBg}`}
                  aria-hidden="true"
                />
                <span>{subj}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul buku, penerbit, atau bab materi..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <select
              value={filterGrade}
              onChange={(e) => setFilterGrade(e.target.value as 'all' | '7' | '8' | '9')}
              aria-label="Filter Jenjang Kelas Buku"
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
            >
              <option value="all">Semua Jenjang (VII–IX)</option>
              <option value="7">Kelas VII (7)</option>
              <option value="8">Kelas VIII (8)</option>
              <option value="9">Kelas IX (9)</option>
            </select>
          </div>

          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {filteredBooks.length} bahan ajar tersimpan
          </span>
        </div>
      </div>

      {/* Bookshelf List */}
      {filteredBooks.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <Library className="w-8 h-8 text-slate-300 mx-auto" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-800">
              {textbooks.length === 0
                ? 'Belum ada Buku atau Bahan Ajar yang diunggah'
                : 'Tidak ada bahan ajar yang cocok dengan filter'}
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {textbooks.length === 0
                ? 'Unggah file PDF, Word, PowerPoint, Excel, atau foto halaman buku paket PAI & Pendidikan Al-Qur’an di atas agar semua bab otomatis masuk ke daftar materi dan bisa langsung dibaca dari aplikasi.'
                : 'Coba pilih filter mapel atau kelas lain untuk melihat buku yang sudah tersimpan.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBooks.map((book) => {
            const theme = getSubjectTheme(book.subject, subjects);
            const bookChapters = chaptersByBookId.get(book.id) || [];
            const bookLkpds = lkpdsByBookId.get(book.id) || [];
            const bookModuls = modulsByBookId.get(book.id) || [];
            const isExpanded = !!expandedBookIds[book.id];
            const isConfirmDelete = confirmDeleteId === book.id;

            return (
              <article
                key={book.id}
                className={`bg-white border rounded-xl overflow-hidden ${theme.borderTint}`}
              >
                <div className={`p-5 border-b border-slate-100 ${theme.surfaceTint}`}>
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <span className={`inline-flex items-center gap-1.5 font-semibold ${theme.subTextAccent}`}>
                          <span
                            className={`w-2 h-2 rounded-xs shrink-0 ${theme.swatchBg}`}
                            aria-hidden="true"
                          />
                          <span>{book.subject}</span>
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="font-semibold text-slate-800">Kelas {book.gradeLevel}</span>
                        <span className="text-slate-300">·</span>
                        <span className="font-mono text-slate-600 tabular-nums">
                          {bookChapters.length || book.chapterCount} bab
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="font-mono text-slate-600 tabular-nums">
                          {bookModuls.length} Modul Ajar
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="font-mono text-slate-600 tabular-nums">
                          {bookLkpds.length} LKPD
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="font-mono text-slate-500 tabular-nums">
                          {formatFileSize(book.fileSizeBytes)}
                        </span>
                      </div>

                      <h3 className="text-base sm:text-lg font-bold text-slate-900">
                        {book.title}
                      </h3>

                      <p className="text-xs text-slate-600">
                        {book.authorOrPublisher ? `${book.authorOrPublisher} · ` : ''}
                        <span className="font-mono text-slate-500">{book.fileName}</span>
                      </p>

                      {book.summary && (
                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed pt-1 max-w-3xl">
                          {book.summary}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void openBookReader(book)}
                        className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${theme.solidButton}`}
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>Buka &amp; Baca</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onNavigateToModul({ bookId: book.id })}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${theme.softButton}`}
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>
                          {bookModuls.length > 0
                            ? `Modul Ajar (${bookModuls.length})`
                            : 'Buat Modul Ajar'}
                        </span>
                      </button>

                      {bookLkpds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => onNavigateToLkpd({ bookId: book.id })}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${theme.softButton}`}
                        >
                          <ClipboardList className="w-3.5 h-3.5" />
                          <span>Buka LKPD ({bookLkpds.length})</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={reattachingBookId === book.id}
                        onClick={() => triggerReattach(book)}
                        title="Simpan ulang salinan file di perangkat ini"
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        <span>
                          {reattachingBookId === book.id ? 'Menyimpan...' : 'Lampirkan Ulang'}
                        </span>
                      </button>

                      {isConfirmDelete ? (
                        <div className="inline-flex items-center gap-1.5 bg-white border border-rose-200 rounded-lg px-2 py-1">
                          <button
                            type="button"
                            disabled={deletingId === book.id}
                            onClick={() => void handleDeleteBook(book)}
                            className="px-2 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded disabled:opacity-50"
                          >
                            {deletingId === book.id ? 'Menghapus...' : 'Hapus Buku & Bab'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(book.id)}
                          aria-label={`Hapus buku ${book.title}`}
                          className="p-2 text-slate-500 hover:text-rose-600 bg-white border border-slate-300 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Expandable Chapters List */}
                <div className="px-5 py-3 bg-white flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedBookIds((prev) => ({ ...prev, [book.id]: !isExpanded }))
                    }
                    className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-slate-900"
                  >
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-slate-500" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500" />
                    )}
                    <span>
                      Daftar Isi &amp; Bab Tersimpan ({bookChapters.length} bab masuk ke Materi, KD &amp; IPK)
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onNavigateToMateri}
                    className={`text-xs font-medium hover:underline ${theme.subTextAccent}`}
                  >
                    Kelola semua di Materi, KD &amp; IPK
                  </button>
                </div>

                {isExpanded && (
                  <div className="border-t border-slate-200 divide-y divide-slate-100">
                    {bookChapters.length === 0 ? (
                      <div className="p-4 text-xs text-slate-500">
                        Bab dari buku ini belum ditemukan di daftar materi atau sudah dihapus terpisah.
                      </div>
                    ) : (
                      bookChapters.map((chapter, idx) => {
                        const matchedLkpd =
                          bookLkpds.find((l) => l.curriculumItemId === chapter.id) ||
                          bookLkpds.find((l) => l.topicTitle === chapter.topicTitle);
                        const matchedModul =
                          bookModuls.find((m) => m.curriculumItemId === chapter.id) ||
                          bookModuls.find((m) => m.topicTitle === chapter.topicTitle);
                        return (
                          <div
                            key={chapter.id}
                            className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                <span className="font-mono text-slate-400 tabular-nums">
                                  {String(idx + 1).padStart(2, '0')}
                                </span>
                                {chapter.kdCode && (
                                  <span className="font-mono font-semibold text-slate-700">
                                    {chapter.kdCode}
                                  </span>
                                )}
                                <span>·</span>
                                <span>Semester {chapter.semester}</span>
                                {subjectUsesPaiElements(chapter.subject) &&
                                  chapter.elementPai !== 'Umum' && (
                                    <>
                                      <span>·</span>
                                      <span>{chapter.elementPai}</span>
                                    </>
                                  )}
                                {chapter.pageRange && (
                                  <>
                                    <span>·</span>
                                    <span className="font-mono text-slate-700">
                                      {chapter.pageRange}
                                    </span>
                                  </>
                                )}
                                <span>·</span>
                                <span className="font-mono tabular-nums">{chapter.allocationJp} JP</span>
                              </div>
                              <p className="text-sm font-semibold text-slate-900">
                                {chapter.topicTitle}
                              </p>
                              <p className="text-xs text-slate-600 line-clamp-2">
                                {chapter.competencyBasic}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
                              {matchedModul && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onNavigateToModul({ bookId: book.id, modulId: matchedModul.id })
                                  }
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-800 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap"
                                >
                                  <Layers className="w-3.5 h-3.5" />
                                  <span>Modul Ajar</span>
                                </button>
                              )}
                              {matchedLkpd && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onNavigateToLkpd({ bookId: book.id, lkpdId: matchedLkpd.id })
                                  }
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
                                >
                                  <ClipboardList className="w-3.5 h-3.5" />
                                  <span>Buka LKPD</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onUseInJournal(chapter)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${theme.softButton}`}
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>Absensi &amp; Jurnal</span>
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Embedded Multi-Format Reader Modal */}
      {readerBook && (
        <PdfBookReaderModal
          book={readerBook}
          chapters={readerChapters}
          theme={readerTheme}
          pdfBlob={readerBlob}
          blobUrl={readerUrl}
          loading={readerLoading}
          missingFile={readerMissingFile}
          error={readerError}
          onClose={closeReader}
          onRequestReattach={() => triggerReattach(readerBook)}
          onUseInJournal={onUseInJournal}
        />
      )}
    </div>
  );
}
