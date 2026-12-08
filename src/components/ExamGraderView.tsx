import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Download,
  FileCheck2,
  FileText,
  GraduationCap,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import { downloadCsv } from '../lib/csvExport';
import { extractPdfMetadataAndText } from '../lib/pdfClient';
import {
  createAssessment,
  deleteExamAnswerKey,
  deleteExamGrading,
  saveExamAnswerKey,
  saveExamGrading,
  saveStudentGradesBatch,
} from '../lib/firestoreService';
import { getSubjectTheme } from '../lib/subjectTheme';
import { formatIndonesianDate, getTodayIsoDate } from '../lib/validation';
import {
  type Assessment,
  type ClassRoom,
  type ExamAnswerKey,
  type ExamAnswerKeyItem,
  type ExamGradingQuestion,
  type ExamGradingRecord,
  type ExamQuestionStatus,
  type ExamScoringMode,
  type Student,
  type TeacherProfile,
  subjectUsesPaiElements,
} from '../types/pai';

interface ExamGraderViewProps {
  uid: string;
  profile: TeacherProfile | null;
  subjects: string[];
  classes: ClassRoom[];
  students: Student[];
  assessments: Assessment[];
  examGradings: ExamGradingRecord[];
  examAnswerKeys: ExamAnswerKey[];
  selectedClassId: string;
  selectedSubject: string;
  onSelectClass: (classId: string) => void;
  onSelectSubject: (subject: string) => void;
  onRefreshAll: () => Promise<void>;
  onNavigateToGradebook: (classId?: string, subject?: string) => void;
}

interface ScanApiResponse {
  result?: {
    studentNameDetected: string;
    classDetected: string;
    totalQuestions: number;
    correctCount: number;
    wrongCount: number;
    blankCount: number;
    score: number;
    passedKkm: boolean;
    summaryNote: string;
    questions: ExamGradingQuestion[];
  };
  error?: string;
}

interface ParseKeyApiResponse {
  result?: {
    detectedTitle: string;
    totalQuestions: number;
    items: ExamAnswerKeyItem[];
    formattedKeyText: string;
  };
  error?: string;
}

function extractMcqLetterClient(rawVal: string): string | null {
  const trimmed = rawVal.trim();
  if (!trimmed) return null;
  const direct = trimmed.match(/^\(?([A-Ea-e])\)?[\s.):\-/]?$/);
  if (direct) return direct[1].toUpperCase();
  const prefixed = trimmed.match(/^(?:pilihan|opsi|jawaban)?\s*\(?([A-Ea-e])\)?(?:[.)\-:\s]|$)/i);
  if (prefixed) {
    const candidate = prefixed[1].toUpperCase();
    if (trimmed.length === 1 || /^[\s(]*[A-Ea-e][).:\-\s]/.test(trimmed)) {
      return candidate;
    }
  }
  return null;
}

function parseClientAnswerKeyText(rawText: string): ExamAnswerKeyItem[] {
  const map = new Map<number, ExamAnswerKeyItem>();
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const lines = normalized.split(/\n+/);
  const multiPerLineRegex = /(?:^|[\s,;|])(\d{1,3})\s*[.):\-=]?\s*([A-Ea-e])(?=$|[\s,;|.])/g;

  for (const line of lines) {
    const cleanLine = line.trim();
    if (!cleanLine) continue;

    const matches = Array.from(cleanLine.matchAll(multiPerLineRegex));
    if (matches.length >= 2) {
      for (const m of matches) {
        const num = Number(m[1]);
        if (num >= 1 && num <= 200) {
          map.set(num, {
            number: num,
            answer: m[2].toUpperCase(),
            questionType: 'pg',
          });
        }
      }
      continue;
    }

    const singleLineMatch = cleanLine.match(/^(\d{1,3})\s*[.):\-=]\s*(.+)$/);
    if (singleLineMatch) {
      const num = Number(singleLineMatch[1]);
      const ans = singleLineMatch[2].trim().slice(0, 160);
      if (num >= 1 && num <= 200 && ans) {
        const letter = extractMcqLetterClient(ans);
        map.set(num, {
          number: num,
          answer: letter && ans.length <= 4 ? letter : ans,
          questionType: letter ? 'pg' : ans.length > 35 ? 'uraian' : 'isian',
        });
      }
      continue;
    }

    if (matches.length === 1) {
      const num = Number(matches[0][1]);
      if (num >= 1 && num <= 200) {
        map.set(num, {
          number: num,
          answer: matches[0][2].toUpperCase(),
          questionType: 'pg',
        });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => a.number - b.number);
}

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca file yang dipilih.'));
    reader.readAsDataURL(file);
  });
}

interface PreparedExamFilePayload {
  kind: 'image' | 'pdf' | 'document';
  fileName: string;
  fileSizeBytes: number;
  previewDataUrl: string;
  mimeType: string;
  dataBase64: string;
  extractedTextFallback: string;
  extractedPageImages: Array<{ pageNum: number; base64Jpeg: string }>;
  pageCount?: number;
}

async function prepareExamImageFromBlob(
  blob: Blob,
  maxDim = 1800,
  quality = 0.88
): Promise<{ dataUrl: string; base64: string; mimeType: 'image/jpeg' }> {
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Browser tidak dapat menampilkan format gambar ini secara langsung.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser tidak mendukung pemrosesan gambar.');
    }
    // Isi latar putih agar PNG/WEBP/GIF transparan tetap terbaca jelas setelah menjadi JPEG
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outMime = 'image/jpeg' as const;
    const dataUrl = canvas.toDataURL(outMime, quality);
    const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, '');
    return { dataUrl, base64, mimeType: outMime };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function decodeTiffFileToJpeg(
  file: File,
  maxDim = 1800,
  quality = 0.88
): Promise<{ dataUrl: string; base64: string; mimeType: 'image/jpeg' }> {
  const utifMod = await import('utif');
  const UTIF = (utifMod.default || utifMod) as {
    decode: (buf: ArrayBuffer) => Array<{ width: number; height: number }>;
    decodeImage: (buf: ArrayBuffer, ifd: { width: number; height: number }) => void;
    toRGBA8: (ifd: { width: number; height: number }) => Uint8Array;
  };

  const buffer = await file.arrayBuffer();
  const ifds = UTIF.decode(buffer);
  if (!ifds || ifds.length === 0) {
    throw new Error('File TIFF tidak memiliki gambar yang dapat dibaca.');
  }
  const firstPage = ifds[0];
  UTIF.decodeImage(buffer, firstPage);
  const rgba = UTIF.toRGBA8(firstPage);

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = firstPage.width;
  srcCanvas.height = firstPage.height;
  const srcCtx = srcCanvas.getContext('2d');
  if (!srcCtx) throw new Error('Browser tidak mendukung pemrosesan gambar TIFF.');

  const imgData = srcCtx.createImageData(firstPage.width, firstPage.height);
  imgData.data.set(rgba);
  srcCtx.putImageData(imgData, 0, 0);

  const scale = Math.min(1, maxDim / Math.max(firstPage.width || 1, firstPage.height || 1));
  const targetW = Math.max(1, Math.round(firstPage.width * scale));
  const targetH = Math.max(1, Math.round(firstPage.height * scale));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = targetW;
  outCanvas.height = targetH;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) throw new Error('Browser tidak mendukung pemrosesan gambar.');

  outCtx.fillStyle = '#ffffff';
  outCtx.fillRect(0, 0, targetW, targetH);
  outCtx.drawImage(srcCanvas, 0, 0, targetW, targetH);

  const dataUrl = outCanvas.toDataURL('image/jpeg', quality);
  return {
    dataUrl,
    base64: dataUrl.replace(/^data:image\/jpeg;base64,/, ''),
    mimeType: 'image/jpeg',
  };
}

async function prepareUniversalExamFile(file: File): Promise<PreparedExamFilePayload> {
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('Ukuran file maksimal 20 MB.');
  }

  const lowerName = file.name.toLowerCase();
  const lowerMime = (file.type || '').toLowerCase();

  const isPdf = lowerMime === 'application/pdf' || lowerName.endsWith('.pdf');
  if (isPdf) {
    const pdfSummary = await extractPdfMetadataAndText(file, 45000, 8);
    const firstThumb = pdfSummary.pageImages[0]?.base64Jpeg
      ? `data:image/jpeg;base64,${pdfSummary.pageImages[0].base64Jpeg}`
      : '';
    return {
      kind: 'pdf',
      fileName: file.name,
      fileSizeBytes: file.size,
      previewDataUrl: firstThumb,
      mimeType: 'application/pdf',
      dataBase64: file.size <= 10 * 1024 * 1024 ? await fileToBase64(file) : '',
      extractedTextFallback: pdfSummary.extractedText,
      extractedPageImages: pdfSummary.pageImages,
      pageCount: pdfSummary.numPages,
    };
  }

  const isOfficeOrText =
    /\.(docx|xlsx|xlsm|pptx|txt|csv|tsv|md|html|htm)$/i.test(lowerName) ||
    lowerMime.includes('wordprocessingml') ||
    lowerMime.includes('spreadsheetml') ||
    lowerMime.includes('presentationml') ||
    lowerMime.startsWith('text/');

  if (isOfficeOrText) {
    if (file.size > 14 * 1024 * 1024) {
      throw new Error('Ukuran dokumen teks/Office maksimal 14 MB.');
    }
    return {
      kind: 'document',
      fileName: file.name,
      fileSizeBytes: file.size,
      previewDataUrl: '',
      mimeType: file.type || 'application/octet-stream',
      dataBase64: await fileToBase64(file),
      extractedTextFallback: '',
      extractedPageImages: [],
    };
  }

  const isHeic =
    lowerMime.includes('heic') ||
    lowerMime.includes('heif') ||
    /\.(heic|heif)$/i.test(lowerName);

  if (isHeic) {
    try {
      const nativeDecoded = await prepareExamImageFromBlob(file);
      return {
        kind: 'image',
        fileName: file.name,
        fileSizeBytes: file.size,
        previewDataUrl: nativeDecoded.dataUrl,
        mimeType: nativeDecoded.mimeType,
        dataBase64: nativeDecoded.base64,
        extractedTextFallback: '',
        extractedPageImages: [],
      };
    } catch {
      try {
        const heic2any = (await import('heic2any')).default;
        const converted = await heic2any({
          blob: file,
          toType: 'image/jpeg',
          quality: 0.9,
        });
        const jpegBlob = Array.isArray(converted) ? converted[0] : converted;
        const prepared = await prepareExamImageFromBlob(jpegBlob);
        return {
          kind: 'image',
          fileName: file.name,
          fileSizeBytes: file.size,
          previewDataUrl: prepared.dataUrl,
          mimeType: prepared.mimeType,
          dataBase64: prepared.base64,
          extractedTextFallback: '',
          extractedPageImages: [],
        };
      } catch {
        // Fallback: kirim raw HEIC/HEIF ke server untuk dikonversi dengan heic-convert / Gemini native HEIC
        if (file.size > 14 * 1024 * 1024) {
          throw new Error('Ukuran file HEIC maksimal 14 MB.');
        }
        return {
          kind: 'image',
          fileName: file.name,
          fileSizeBytes: file.size,
          previewDataUrl: '',
          mimeType: lowerName.endsWith('.heif') ? 'image/heif' : 'image/heic',
          dataBase64: await fileToBase64(file),
          extractedTextFallback: '',
          extractedPageImages: [],
        };
      }
    }
  }

  const isTiff = lowerMime.includes('tiff') || /\.(tif|tiff)$/i.test(lowerName);
  if (isTiff) {
    try {
      const nativeDecoded = await prepareExamImageFromBlob(file);
      return {
        kind: 'image',
        fileName: file.name,
        fileSizeBytes: file.size,
        previewDataUrl: nativeDecoded.dataUrl,
        mimeType: nativeDecoded.mimeType,
        dataBase64: nativeDecoded.base64,
        extractedTextFallback: '',
        extractedPageImages: [],
      };
    } catch {
      const tiffDecoded = await decodeTiffFileToJpeg(file);
      return {
        kind: 'image',
        fileName: file.name,
        fileSizeBytes: file.size,
        previewDataUrl: tiffDecoded.dataUrl,
        mimeType: tiffDecoded.mimeType,
        dataBase64: tiffDecoded.base64,
        extractedTextFallback: '',
        extractedPageImages: [],
      };
    }
  }

  // Gambar standar (JPG, PNG, WEBP, AVIF, BMP, GIF, JFIF, SVG) atau file foto tak dikenal
  try {
    const decoded = await prepareExamImageFromBlob(file);
    return {
      kind: 'image',
      fileName: file.name,
      fileSizeBytes: file.size,
      previewDataUrl: decoded.dataUrl,
      mimeType: decoded.mimeType,
      dataBase64: decoded.base64,
      extractedTextFallback: '',
      extractedPageImages: [],
    };
  } catch {
    if (file.size > 14 * 1024 * 1024) {
      throw new Error('Ukuran file maksimal 14 MB.');
    }
    return {
      kind: 'image',
      fileName: file.name,
      fileSizeBytes: file.size,
      previewDataUrl: '',
      mimeType: file.type || 'application/octet-stream',
      dataBase64: await fileToBase64(file),
      extractedTextFallback: '',
      extractedPageImages: [],
    };
  }
}

function computeExamScore(
  correctCount: number,
  totalQuestions: number,
  scoringMode: ExamScoringMode,
  pointsPerCorrect: number
): number {
  const safeTotal = Math.max(1, totalQuestions);
  const safeCorrect = Math.max(0, correctCount);
  if (scoringMode === 'per_question') {
    return Math.min(100, Math.round(safeCorrect * pointsPerCorrect * 10) / 10);
  }
  return Math.min(100, Math.round((safeCorrect / safeTotal) * 1000) / 10);
}

export function ExamGraderView({
  uid,
  profile,
  subjects,
  classes,
  students,
  assessments,
  examGradings,
  examAnswerKeys,
  selectedClassId,
  selectedSubject,
  onSelectClass,
  onSelectSubject,
  onRefreshAll,
  onNavigateToGradebook,
}: ExamGraderViewProps) {
  const activeSubject = subjects.includes(selectedSubject) ? selectedSubject : subjects[0];
  const subjectTheme = getSubjectTheme(activeSubject, subjects);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const keyFileInputRef = useRef<HTMLInputElement | null>(null);
  const prevSubjectRef = useRef<string>(activeSubject);
  const userClearedKeyRef = useRef<boolean>(false);

  // Pengaturan Pemeriksaan Ulangan
  const [examTitle, setExamTitle] = useState('Ulangan Harian');
  const [date, setDate] = useState(getTodayIsoDate());
  const [classId, setClassId] = useState(selectedClassId || classes[0]?.id || '');
  const [kkmInput, setKkmInput] = useState(String(profile?.kktp ?? 75));
  const [scoringMode, setScoringMode] = useState<ExamScoringMode>('per_question');
  const [pointsInput, setPointsInput] = useState('10');
  const [questionCountHintInput, setQuestionCountHintInput] = useState('');
  const [answerKey, setAnswerKey] = useState('');

  // State Master Kunci Jawaban (otomatis dibawa)
  const [activeKeyId, setActiveKeyId] = useState<string>('');
  const [activeKeyItems, setActiveKeyItems] = useState<ExamAnswerKeyItem[]>([]);
  const [activeKeyFileName, setActiveKeyFileName] = useState<string>('');
  const [uploadingKey, setUploadingKey] = useState(false);
  const [savingKey, setSavingKey] = useState(false);
  const [deletingKeyId, setDeletingKeyId] = useState<string | null>(null);
  const [showKeyEditor, setShowKeyEditor] = useState(false);

  // State Foto / File Lembar Jawaban (hanya di memori browser, tidak dikirim ke Firestore)
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string>('');
  const [sheetFileKind, setSheetFileKind] = useState<'image' | 'pdf' | 'document'>('image');
  const [sheetBase64, setSheetBase64] = useState<string>('');
  const [sheetMimeType, setSheetMimeType] = useState<string>('image/jpeg');
  const [sheetFileName, setSheetFileName] = useState<string>('');
  const [sheetFileSize, setSheetFileSize] = useState<number>(0);
  const [sheetTextFallback, setSheetTextFallback] = useState<string>('');
  const [sheetPageImages, setSheetPageImages] = useState<Array<{ pageNum: number; base64Jpeg: string }>>([]);
  const [sheetPageCount, setSheetPageCount] = useState<number>(0);
  const [loadingSheetFile, setLoadingSheetFile] = useState<boolean>(false);

  // State Hasil & Koreksi
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [studentId, setStudentId] = useState<string>('');
  const [studentName, setStudentName] = useState<string>('');
  const [questions, setQuestions] = useState<ExamGradingQuestion[]>([]);
  const [manualTotalQuestions, setManualTotalQuestions] = useState<number>(10);
  const [manualCorrectCount, setManualCorrectCount] = useState<number>(0);
  const [manualBlankCount, setManualBlankCount] = useState<number>(0);
  const [summaryNote, setSummaryNote] = useState<string>('');
  const [savedAssessmentId, setSavedAssessmentId] = useState<string>('');

  // Status proses
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [historySearch, setHistorySearch] = useState('');
  const [historyClassFilter, setHistoryClassFilter] = useState('ALL');

  const subjectKeys = useMemo(
    () => examAnswerKeys.filter((k) => k.subject === activeSubject),
    [examAnswerKeys, activeSubject]
  );

  // Otomatis bawa Kunci Jawaban Master tersimpan saat mapel berubah atau data baru dimuat
  useEffect(() => {
    const subjectChanged = prevSubjectRef.current !== activeSubject;
    if (subjectChanged) {
      prevSubjectRef.current = activeSubject;
      userClearedKeyRef.current = false;

      if (subjectKeys.length > 0) {
        const matchedByTitle = subjectKeys.find(
          (k) => k.title.toLowerCase() === examTitle.trim().toLowerCase()
        );
        const picked = matchedByTitle || subjectKeys[0];
        const parsedItems =
          Array.isArray(picked.items) && picked.items.length > 0
            ? picked.items
            : parseClientAnswerKeyText(picked.keyText);
        setActiveKeyId(picked.id);
        setAnswerKey(picked.keyText);
        setActiveKeyItems(parsedItems);
        setActiveKeyFileName(picked.sourceFileName || '');
        setQuestionCountHintInput(String(picked.totalQuestions || parsedItems.length || ''));
        setManualTotalQuestions(Math.max(1, picked.totalQuestions || parsedItems.length || 10));
      } else {
        setActiveKeyId('');
        setAnswerKey('');
        setActiveKeyItems([]);
        setActiveKeyFileName('');
      }
      return;
    }

    if (activeKeyId) {
      const stillExists = examAnswerKeys.find((k) => k.id === activeKeyId);
      if (!stillExists) {
        setActiveKeyId('');
      }
      return;
    }

    if (!answerKey.trim() && !userClearedKeyRef.current && subjectKeys.length > 0) {
      const matchedByTitle = subjectKeys.find(
        (k) => k.title.toLowerCase() === examTitle.trim().toLowerCase()
      );
      const picked = matchedByTitle || subjectKeys[0];
      const parsedItems =
        Array.isArray(picked.items) && picked.items.length > 0
          ? picked.items
          : parseClientAnswerKeyText(picked.keyText);
      setActiveKeyId(picked.id);
      setAnswerKey(picked.keyText);
      setActiveKeyItems(parsedItems);
      setActiveKeyFileName(picked.sourceFileName || '');
      if (!questionCountHintInput.trim()) {
        setQuestionCountHintInput(String(picked.totalQuestions || parsedItems.length || ''));
      }
      setManualTotalQuestions(Math.max(1, picked.totalQuestions || parsedItems.length || 10));
    }
  }, [activeSubject, subjectKeys, examAnswerKeys, activeKeyId, answerKey, examTitle, questionCountHintInput]);

  const activeClass = useMemo(
    () => classes.find((c) => c.id === classId) || null,
    [classes, classId]
  );

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.classId === classId)
        .sort((a, b) => a.orderIndex - b.orderIndex || a.name.localeCompare(b.name)),
    [students, classId]
  );

  const parsedKkm = useMemo(() => {
    const num = Number(kkmInput);
    return Number.isFinite(num) ? Math.min(100, Math.max(0, num)) : 75;
  }, [kkmInput]);

  const parsedPoints = useMemo(() => {
    const num = Number(pointsInput);
    return Number.isFinite(num) && num > 0 ? Math.min(100, Math.max(0.1, num)) : 10;
  }, [pointsInput]);

  // Hitung skor langsung dari daftar soal (jika ada) atau input ringkas
  const liveStats = useMemo(() => {
    const hasQuestions = questions.length > 0;
    const total = hasQuestions ? Math.max(1, questions.length) : Math.max(1, manualTotalQuestions);
    const correct = hasQuestions
      ? questions.filter((q) => q.status === 'benar').length
      : Math.min(total, Math.max(0, manualCorrectCount));
    const blank = hasQuestions
      ? questions.filter((q) => q.status === 'kosong').length
      : Math.min(Math.max(0, total - correct), Math.max(0, manualBlankCount));
    const wrong = Math.max(0, total - correct - blank);
    const needReview = hasQuestions ? questions.filter((q) => q.status === 'perlu_cek').length : 0;
    const score = computeExamScore(correct, total, scoringMode, parsedPoints);
    const passedKkm = score >= parsedKkm;
    return { total, correct, wrong, blank, needReview, score, passedKkm };
  }, [
    questions,
    manualTotalQuestions,
    manualCorrectCount,
    manualBlankCount,
    scoringMode,
    parsedPoints,
    parsedKkm,
  ]);

  const applySavedAnswerKey = (keyObj: ExamAnswerKey) => {
    const parsedItems =
      Array.isArray(keyObj.items) && keyObj.items.length > 0
        ? keyObj.items
        : parseClientAnswerKeyText(keyObj.keyText);
    userClearedKeyRef.current = false;
    setActiveKeyId(keyObj.id);
    setAnswerKey(keyObj.keyText);
    setActiveKeyItems(parsedItems);
    setActiveKeyFileName(keyObj.sourceFileName || '');
    setQuestionCountHintInput(String(keyObj.totalQuestions || parsedItems.length || ''));
    setManualTotalQuestions(Math.max(1, keyObj.totalQuestions || parsedItems.length || 10));
    if (keyObj.title && (examTitle.trim() === 'Ulangan Harian' || !examTitle.trim())) {
      setExamTitle(keyObj.title);
    }
    setNoticeMsg(
      `Kunci jawaban "${keyObj.title}" (${parsedItems.length} soal) aktif dan dibawa otomatis untuk pemeriksaan.`
    );
    setErrorMsg(null);
  };

  const handleSelectSavedKeyId = (nextId: string) => {
    if (!nextId) {
      userClearedKeyRef.current = true;
      setActiveKeyId('');
      setAnswerKey('');
      setActiveKeyItems([]);
      setActiveKeyFileName('');
      return;
    }
    const found = examAnswerKeys.find((k) => k.id === nextId);
    if (found) {
      applySavedAnswerKey(found);
    }
  };

  const handleManualKeyTextChange = (nextText: string) => {
    setAnswerKey(nextText);
    const parsed = parseClientAnswerKeyText(nextText);
    setActiveKeyItems(parsed);
    if (parsed.length > 0) {
      userClearedKeyRef.current = false;
      setQuestionCountHintInput(String(parsed[parsed.length - 1].number));
    }
  };

  const handleSaveManualAnswerKey = async () => {
    const cleanText = answerKey.trim();
    if (!cleanText) {
      setErrorMsg('Isi kunci jawaban terlebih dahulu sebelum menyimpannya sebagai Kunci Master.');
      return;
    }

    const parsedItems =
      activeKeyItems.length > 0 ? activeKeyItems : parseClientAnswerKeyText(cleanText);
    const itemsToSave: ExamAnswerKeyItem[] =
      parsedItems.length > 0
        ? parsedItems
        : [{ number: 1, answer: cleanText.slice(0, 160), questionType: 'isian' }];

    setSavingKey(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const targetTitle = examTitle.trim() || 'Ulangan Harian';
      const matchingExisting =
        examAnswerKeys.find((k) => k.id === activeKeyId) ||
        subjectKeys.find((k) => k.title.toLowerCase() === targetTitle.toLowerCase());

      const savedId = await saveExamAnswerKey(
        uid,
        {
          title: targetTitle,
          subject: activeSubject,
          totalQuestions: itemsToSave[itemsToSave.length - 1]?.number || itemsToSave.length,
          keyText: cleanText,
          sourceFileName: activeKeyFileName || 'Input Manual',
          items: itemsToSave,
        },
        matchingExisting?.id
      );

      setActiveKeyId(savedId);
      setActiveKeyItems(itemsToSave);
      if (!activeKeyFileName) setActiveKeyFileName('Input Manual');
      userClearedKeyRef.current = false;
      await onRefreshAll();
      setNoticeMsg(
        `Kunci jawaban "${targetTitle}" (${itemsToSave.length} soal) disimpan & akan selalu dibawa otomatis.`
      );
      setShowKeyEditor(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan kunci jawaban.');
    } finally {
      setSavingKey(false);
    }
  };

  const handleDeleteActiveAnswerKey = async () => {
    if (!activeKeyId || deletingKeyId) return;
    setDeletingKeyId(activeKeyId);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      await deleteExamAnswerKey(activeKeyId);
      userClearedKeyRef.current = true;
      setActiveKeyId('');
      setAnswerKey('');
      setActiveKeyItems([]);
      setActiveKeyFileName('');
      await onRefreshAll();
      setNoticeMsg('Kunci jawaban master dihapus.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghapus kunci jawaban.');
    } finally {
      setDeletingKeyId(null);
    }
  };

  const handleUploadAnswerKey = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setUploadingKey(true);
    setErrorMsg(null);
    setNoticeMsg(null);

    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        throw new Error('Sesi akun tidak ditemukan. Silakan masuk ulang.');
      }

      const prepared = await prepareUniversalExamFile(file);

      const res = await fetch('/api/exam-grader/parse-key', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fileName: prepared.fileName,
          mimeType: prepared.mimeType,
          dataBase64: prepared.dataBase64,
          extractedTextFallback: prepared.extractedTextFallback,
          extractedPageImages: prepared.extractedPageImages,
          subject: activeSubject,
          examTitle: examTitle.trim(),
        }),
      });

      const payload = (await res.json()) as ParseKeyApiResponse;
      if (!res.ok || !payload.result) {
        throw new Error(payload.error || 'Gagal membaca kunci jawaban dari file.');
      }

      const r = payload.result;
      const shouldAdoptTitle =
        Boolean(r.detectedTitle) &&
        (!examTitle.trim() || examTitle.trim().toLowerCase() === 'ulangan harian');
      const finalTitle = shouldAdoptTitle
        ? r.detectedTitle
        : examTitle.trim() || r.detectedTitle || `Kunci ${file.name.replace(/\.[^.]+$/, '')}`;

      if (shouldAdoptTitle) {
        setExamTitle(finalTitle);
      }

      setAnswerKey(r.formattedKeyText);
      setActiveKeyItems(r.items);
      setActiveKeyFileName(file.name);
      setQuestionCountHintInput(String(r.totalQuestions || r.items.length));
      setManualTotalQuestions(Math.max(1, r.totalQuestions || r.items.length));
      userClearedKeyRef.current = false;

      // Simpan otomatis ke Firestore agar selalu terbawa di semua lembar siswa & perangkat
      const existingSameTitle = subjectKeys.find(
        (k) => k.title.toLowerCase() === finalTitle.toLowerCase()
      );
      const savedId = await saveExamAnswerKey(
        uid,
        {
          title: finalTitle,
          subject: activeSubject,
          totalQuestions: r.totalQuestions || r.items.length,
          keyText: r.formattedKeyText,
          sourceFileName: file.name,
          items: r.items,
        },
        existingSameTitle?.id
      );

      setActiveKeyId(savedId);
      await onRefreshAll();
      setNoticeMsg(
        `Kunci jawaban "${finalTitle}" (${r.items.length} soal) berhasil terbaca dari ${file.name} dan otomatis dibawa untuk seluruh lembar siswa.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses file kunci jawaban.');
    } finally {
      setUploadingKey(false);
    }
  };

  const handleSelectPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setLoadingSheetFile(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const prepared = await prepareUniversalExamFile(file);
      setPhotoPreviewUrl(prepared.previewDataUrl);
      setSheetFileKind(prepared.kind);
      setSheetBase64(prepared.dataBase64);
      setSheetMimeType(prepared.mimeType);
      setSheetFileName(prepared.fileName);
      setSheetFileSize(prepared.fileSizeBytes);
      setSheetTextFallback(prepared.extractedTextFallback);
      setSheetPageImages(prepared.extractedPageImages);
      setSheetPageCount(prepared.pageCount || 0);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat file lembar ulangan.');
    } finally {
      setLoadingSheetFile(false);
    }
  };

  const tryAutoMatchStudent = (detectedName: string, targetClassId: string) => {
    const cleaned = detectedName.trim().toLowerCase();
    if (!cleaned) return null;
    const pool = targetClassId
      ? students.filter((s) => s.classId === targetClassId)
      : students;
    return (
      pool.find((s) => s.name.toLowerCase() === cleaned) ||
      pool.find(
        (s) =>
          s.name.toLowerCase().includes(cleaned) || cleaned.includes(s.name.toLowerCase())
      ) ||
      null
    );
  };

  const hasLoadedSheet = Boolean(sheetBase64 || sheetTextFallback || sheetPageImages.length > 0);

  const handleScanExamPhoto = async () => {
    if (!hasLoadedSheet) {
      setErrorMsg('Pilih foto atau file lembar ulangan siswa terlebih dahulu.');
      return;
    }

    setScanning(true);
    setErrorMsg(null);
    setNoticeMsg(null);

    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        throw new Error('Sesi akun tidak ditemukan. Silakan masuk ulang.');
      }

      const effectiveKeyItems =
        activeKeyItems.length > 0 ? activeKeyItems : parseClientAnswerKeyText(answerKey);
      const hintNum = Number(questionCountHintInput);

      const res = await fetch('/api/exam-grader/scan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          dataBase64: sheetBase64,
          imageBase64: sheetBase64,
          fileName: sheetFileName,
          mimeType: sheetMimeType,
          extractedTextFallback: sheetTextFallback,
          extractedPageImages: sheetPageImages,
          examTitle: examTitle.trim() || 'Ulangan Harian',
          subject: activeSubject,
          scoringMode,
          pointsPerCorrect: parsedPoints,
          questionCountHint: Number.isFinite(hintNum) && hintNum > 0 ? Math.round(hintNum) : 0,
          answerKey: answerKey.trim(),
          answerKeyItems: effectiveKeyItems,
          kkm: parsedKkm,
        }),
      });

      const payload = (await res.json()) as ScanApiResponse;
      if (!res.ok || !payload.result) {
        throw new Error(payload.error || 'Gagal membaca foto lembar ulangan.');
      }

      const r = payload.result;
      setEditingRecordId(null);
      setSavedAssessmentId('');
      setQuestions(r.questions || []);
      setManualTotalQuestions(r.totalQuestions);
      setManualCorrectCount(r.correctCount);
      setManualBlankCount(r.blankCount);
      setSummaryNote(r.summaryNote || '');

      let resolvedClassId = classId;
      if (r.classDetected) {
        const clsMatch = classes.find(
          (c) =>
            c.name.toLowerCase() === r.classDetected.trim().toLowerCase() ||
            r.classDetected.toLowerCase().includes(c.name.toLowerCase())
        );
        if (clsMatch) {
          resolvedClassId = clsMatch.id;
          setClassId(clsMatch.id);
          onSelectClass(clsMatch.id);
        }
      }

      const matchedStu = tryAutoMatchStudent(r.studentNameDetected, resolvedClassId);
      if (matchedStu) {
        setStudentId(matchedStu.id);
        setStudentName(matchedStu.name);
      } else {
        setStudentId('');
        setStudentName(r.studentNameDetected || '');
      }

      const keySuffix =
        effectiveKeyItems.length > 0
          ? ` dengan pencocokan Kunci Jawaban Master (${effectiveKeyItems.length} nomor)`
          : '';
      setNoticeMsg(
        `Foto berhasil dibaca (${r.totalQuestions} soal)${keySuffix}. Silakan cek hasil di sebelah kanan lalu simpan.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Terjadi kesalahan saat memeriksa foto ulangan.'
      );
    } finally {
      setScanning(false);
    }
  };

  const handleQuestionStatusChange = (index: number, nextStatus: ExamQuestionStatus) => {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === index ? { ...q, status: nextStatus } : q))
    );
  };

  const handleQuestionStudentAnswerChange = (index: number, nextAns: string) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== index) return q;
        const cleanNext = nextAns.slice(0, 120);
        const trimmed = cleanNext.trim();
        let nextStatus = q.status;

        if (!trimmed || trimmed === '-') {
          nextStatus = 'kosong';
        } else {
          const stuLetter = extractMcqLetterClient(trimmed);
          const keyLetter = extractMcqLetterClient(q.correctAnswer || '');
          if (stuLetter && keyLetter) {
            nextStatus = stuLetter === keyLetter ? 'benar' : 'salah';
          }
        }

        return { ...q, studentAnswer: cleanNext, status: nextStatus };
      })
    );
  };

  const handleAddBlankQuestionRow = () => {
    setQuestions((prev) => {
      const nextNumber = prev.length + 1;
      const keyMatch = activeKeyItems.find((k) => k.number === nextNumber);
      return [
        ...prev,
        {
          number: nextNumber,
          studentAnswer: '-',
          correctAnswer: keyMatch?.answer || '-',
          status: keyMatch ? 'kosong' : 'benar',
          note: '',
        },
      ];
    });
  };

  const handleSaveRecord = async (pushToGradebook: boolean) => {
    const cleanStudentName = studentName.trim();
    if (!cleanStudentName) {
      setErrorMsg('Isi atau pilih nama siswa terlebih dahulu sebelum menyimpan.');
      return;
    }

    if (pushToGradebook && (!activeClass || !studentId)) {
      setErrorMsg(
        'Untuk memasukkan ke Daftar Nilai, pilih Kelas dan cocokkan Nama Siswa dari daftar kelas terlebih dahulu.'
      );
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    setNoticeMsg(null);

    try {
      let targetAssessmentId = savedAssessmentId;

      if (pushToGradebook && activeClass && studentId) {
        const cleanTitle = (examTitle.trim() || 'Ulangan Harian').slice(0, 120);
        const existingAss =
          assessments.find((a) => a.id === savedAssessmentId) ||
          assessments.find(
            (a) =>
              a.classId === activeClass.id &&
              (a.subject || subjects[0]) === activeSubject &&
              a.title.toLowerCase() === cleanTitle.toLowerCase()
          );

        if (existingAss) {
          targetAssessmentId = existingAss.id;
        } else {
          targetAssessmentId = await createAssessment(uid, {
            classId: activeClass.id,
            className: activeClass.name,
            subject: activeSubject,
            title: cleanTitle,
            category: 'Sumatif',
            elementPai: subjectUsesPaiElements(activeSubject) ? "Al-Qur'an dan Hadis" : 'Umum',
            date,
            maxScore: 100,
            weight: 30,
          });
        }

        await saveStudentGradesBatch(uid, activeClass.id, [
          {
            assessmentId: targetAssessmentId,
            studentId,
            score: liveStats.score,
            note: `Dari Pemeriksaan Foto (${liveStats.correct}/${liveStats.total} benar)`,
            exists: false,
          },
        ]);
        setSavedAssessmentId(targetAssessmentId);
      }

      const savedId = await saveExamGrading(
        uid,
        {
          examTitle: examTitle.trim() || 'Ulangan Harian',
          subject: activeSubject,
          classId: activeClass?.id || '',
          className: activeClass?.name || '',
          studentId: studentId || '',
          studentName: cleanStudentName,
          date,
          kkm: parsedKkm,
          scoringMode,
          pointsPerCorrect: parsedPoints,
          totalQuestions: liveStats.total,
          correctCount: liveStats.correct,
          wrongCount: liveStats.wrong,
          blankCount: liveStats.blank,
          score: liveStats.score,
          passedKkm: liveStats.passedKkm,
          answerKey: answerKey.trim(),
          summaryNote: summaryNote.trim(),
          questionsJson: JSON.stringify(questions).slice(0, 6000),
          savedAssessmentId: targetAssessmentId,
        },
        editingRecordId || undefined
      );

      setEditingRecordId(savedId);
      await onRefreshAll();
      setNoticeMsg(
        pushToGradebook
          ? `Nilai ${liveStats.score} untuk ${cleanStudentName} berhasil disimpan dan masuk ke Daftar Nilai.`
          : `Hasil ulangan ${cleanStudentName} (${liveStats.score}) berhasil disimpan ke riwayat.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan hasil ulangan.');
    } finally {
      setSaving(false);
    }
  };

  const handleLoadHistoryRecord = (rec: ExamGradingRecord) => {
    setEditingRecordId(rec.id);
    setExamTitle(rec.examTitle);
    if (rec.subject && subjects.includes(rec.subject)) {
      onSelectSubject(rec.subject);
    }
    setDate(rec.date || getTodayIsoDate());
    setClassId(rec.classId || '');
    setStudentId(rec.studentId || '');
    setStudentName(rec.studentName);
    setKkmInput(String(rec.kkm));
    setScoringMode(rec.scoringMode);
    setPointsInput(String(rec.pointsPerCorrect));
    if (rec.answerKey) {
      setAnswerKey(rec.answerKey);
      setActiveKeyItems(parseClientAnswerKeyText(rec.answerKey));
    }
    setSummaryNote(rec.summaryNote || '');
    setSavedAssessmentId(rec.savedAssessmentId || '');
    setManualTotalQuestions(rec.totalQuestions);
    setManualCorrectCount(rec.correctCount);
    setManualBlankCount(rec.blankCount);
    try {
      const parsed = JSON.parse(rec.questionsJson || '[]') as ExamGradingQuestion[];
      setQuestions(Array.isArray(parsed) ? parsed : []);
    } catch {
      setQuestions([]);
    }
    setPhotoPreviewUrl('');
    setSheetBase64('');
    setSheetFileName('');
    setSheetFileSize(0);
    setSheetTextFallback('');
    setSheetPageImages([]);
    setSheetPageCount(0);
    setErrorMsg(null);
    setNoticeMsg(`Memuat hasil pemeriksaan ${rec.studentName}.`);
  };

  // Lembar Baru mempertahankan Kunci Jawaban Master & aturan nilai agar tinggal foto lembar siswa berikutnya
  const handleResetForm = () => {
    setEditingRecordId(null);
    setStudentId('');
    setStudentName('');
    setQuestions([]);
    setManualTotalQuestions(Math.max(1, activeKeyItems.length || 10));
    setManualCorrectCount(0);
    setManualBlankCount(0);
    setSummaryNote('');
    setSavedAssessmentId('');
    setPhotoPreviewUrl('');
    setSheetBase64('');
    setSheetFileName('');
    setSheetFileSize(0);
    setSheetTextFallback('');
    setSheetPageImages([]);
    setSheetPageCount(0);
    setErrorMsg(null);
    setNoticeMsg(
      activeKeyItems.length > 0
        ? `Siap memeriksa lembar berikutnya · Kunci jawaban (${activeKeyItems.length} soal) tetap terbawa otomatis.`
        : null
    );
  };

  const handleDeleteHistory = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    try {
      await deleteExamGrading(id);
      if (editingRecordId === id) {
        handleResetForm();
      }
      await onRefreshAll();
    } finally {
      setDeletingId(null);
    }
  };

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return examGradings.filter((item) => {
      if (historyClassFilter !== 'ALL' && (item.classId || '') !== historyClassFilter) return false;
      if (
        q &&
        !item.studentName.toLowerCase().includes(q) &&
        !item.examTitle.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [examGradings, historySearch, historyClassFilter]);

  const handleExportHistoryCsv = () => {
    const headers = [
      'No',
      'Tanggal',
      'Judul Ulangan',
      'Mata Pelajaran',
      'Kelas',
      'Nama Siswa',
      'Benar',
      'Salah',
      'Kosong',
      'Total Soal',
      'Nilai',
      'KKM',
      'Ketuntasan',
    ];
    const rows = filteredHistory.map((r, idx) => [
      idx + 1,
      r.date,
      r.examTitle,
      r.subject,
      r.className || '-',
      r.studentName,
      r.correctCount,
      r.wrongCount,
      r.blankCount,
      r.totalQuestions,
      r.score,
      r.kkm,
      r.passedKkm ? 'Tuntas' : 'Remedial',
    ]);
    downloadCsv('Rekap_Periksa_Ulangan.csv', headers, rows);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Ruang Periksa Ulangan (Foto Lembar Jawaban)</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Unggah kunci jawaban satu kali agar otomatis terbawa untuk seluruh siswa, lalu foto lembar jawaban untuk dinilai presisi.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetForm}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Lembar Baru</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateToGradebook(classId || undefined, activeSubject)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100"
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Buka Daftar Nilai</span>
          </button>
        </div>
      </div>

      {/* Subject Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {subjects.map((subj) => {
          const theme = getSubjectTheme(subj, subjects);
          const active = subj === activeSubject;
          return (
            <button
              key={subj}
              type="button"
              onClick={() => onSelectSubject(subj)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                active ? theme.activeSegment : theme.inactiveSegment
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-xs shrink-0 ${active ? 'bg-white' : theme.swatchBg}`}
                aria-hidden="true"
              />
              <span>{subj}</span>
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs font-medium text-rose-800">
          {errorMsg}
        </div>
      )}

      {noticeMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-medium text-emerald-800">
          {noticeMsg}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* KOLOM KIRI: ATURAN PENILAIAN, KUNCI MASTER OTOMATIS & UPLOAD FOTO */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">1. Aturan Nilai, Kunci Master &amp; Foto</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Unggah kunci jawaban &amp; atur KKM satu kali, lalu periksa lembar tiap siswa secara berurutan.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Judul Ulangan *</label>
              <input
                type="text"
                maxLength={140}
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="Mis. Ulangan Harian Bab 1"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Kelas (Opsional)</label>
              <select
                value={classId}
                onChange={(e) => {
                  setClassId(e.target.value);
                  setStudentId('');
                  if (e.target.value) onSelectClass(e.target.value);
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="">-- Pilih Kelas --</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    Kelas {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* KKM & Mode Hitung */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">Batas KKM</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={kkmInput}
                  onChange={(e) => setKkmInput(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Jumlah Soal <span className="font-normal text-slate-500">(Opsional)</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={questionCountHintInput}
                  onChange={(e) => setQuestionCountHintInput(e.target.value)}
                  placeholder="Otomatis dari kunci/foto"
                  className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                Cara Hitung Nilai
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setScoringMode('per_question')}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg border text-left transition-colors ${
                    scoringMode === 'per_question'
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  Nilai per 1 Soal Benar
                </button>
                <button
                  type="button"
                  onClick={() => setScoringMode('auto_100')}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg border text-left transition-colors ${
                    scoringMode === 'auto_100'
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  Otomatis Skala 100
                </button>
              </div>
            </div>

            {scoringMode === 'per_question' ? (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Poin per 1 Soal Benar (Maksimal total nilai 100)
                </label>
                <input
                  type="number"
                  min={0.5}
                  max={100}
                  step="0.5"
                  value={pointsInput}
                  onChange={(e) => setPointsInput(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white"
                />
                <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                  Contoh: jika 10 soal dan poin per soal = 10, benar 8 soal bernilai 80.
                </p>
              </div>
            ) : (
              <p className="text-[11px] text-slate-600">
                Nilai dihitung otomatis: (Jumlah Benar ÷ Total Soal) × 100.
              </p>
            )}
          </div>

          {/* KUNCI JAWABAN MASTER (OTOMATIS DIBAWA) */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <input
              ref={keyFileInputRef}
              type="file"
              accept="image/*,.heic,.heif,.avif,.jfif,.bmp,.tif,.tiff,.pdf,.docx,.xlsx,.xlsm,.pptx,.txt,.csv,.html"
              onChange={handleUploadAnswerKey}
              className="hidden"
            />

            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-emerald-700 shrink-0" />
                  <h4 className="text-xs font-bold text-slate-900">
                    Kunci Jawaban Master
                  </h4>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Otomatis dibawa &amp; dicocokkan ke setiap lembar siswa.
                </p>
              </div>

              <button
                type="button"
                disabled={uploadingKey}
                onClick={() => keyFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 disabled:opacity-50 rounded-lg shrink-0"
              >
                {uploadingKey ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Membaca...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    <span>Unggah Kunci</span>
                  </>
                )}
              </button>
            </div>

            {examAnswerKeys.length > 0 && (
              <div className="flex items-center gap-2">
                <select
                  value={activeKeyId}
                  onChange={(e) => handleSelectSavedKeyId(e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">-- Tanpa Kunci Tersimpan (Manual / Bebas) --</option>
                  {subjectKeys.length > 0 && (
                    <optgroup label={activeSubject}>
                      {subjectKeys.map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.title} ({k.items?.length || k.totalQuestions} soal)
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {examAnswerKeys.some((k) => k.subject !== activeSubject) && (
                    <optgroup label="Mata Pelajaran Lainnya">
                      {examAnswerKeys
                        .filter((k) => k.subject !== activeSubject)
                        .map((k) => (
                          <option key={k.id} value={k.id}>
                            {k.title} · {k.subject} ({k.items?.length || k.totalQuestions} soal)
                          </option>
                        ))}
                    </optgroup>
                  )}
                </select>
                {activeKeyId && (
                  <button
                    type="button"
                    disabled={deletingKeyId === activeKeyId}
                    onClick={handleDeleteActiveAnswerKey}
                    aria-label="Hapus kunci jawaban terpilih"
                    className="p-1.5 text-slate-400 hover:text-rose-600 border border-slate-200 bg-white rounded-lg disabled:opacity-40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {activeKeyItems.length > 0 ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 tabular-nums">
                  <span>
                    <strong className="text-emerald-800">{activeKeyItems.length} nomor aktif</strong>
                    {activeKeyFileName ? ` · ${activeKeyFileName}` : ''}
                    {activeKeyId ? ' · Tersimpan otomatis' : ' · Belum disimpan ke daftar'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowKeyEditor((v) => !v)}
                    className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>{showKeyEditor ? 'Tutup Editor' : 'Edit Manual'}</span>
                  </button>
                </div>

                <div className="max-h-28 overflow-y-auto bg-white border border-slate-200 rounded-lg p-2 grid grid-cols-4 sm:grid-cols-5 gap-1.5">
                  {activeKeyItems.map((it) => (
                    <div
                      key={it.number}
                      className="px-2 py-1 bg-slate-50 border border-slate-200/80 rounded-md text-[11px] font-mono tabular-nums truncate"
                      title={`No. ${it.number}: ${it.answer}`}
                    >
                      <span className="text-slate-400 mr-1">{it.number}.</span>
                      <span className="font-bold text-slate-900">{it.answer}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                  <span>Foto (JPG/PNG/HEIC/TIFF), PDF, Word, Excel, atau teks.</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowKeyEditor((v) => !v)}
                  className="font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  {showKeyEditor ? 'Tutup Input Manual' : 'Tulis Manual'}
                </button>
              </div>
            )}

            {(showKeyEditor || (!activeKeyId && answerKey.trim().length > 0)) && (
              <div className="space-y-2 pt-1 border-t border-slate-200/70">
                <textarea
                  rows={3}
                  maxLength={4000}
                  value={answerKey}
                  onChange={(e) => handleManualKeyTextChange(e.target.value)}
                  placeholder="Contoh: 1. A  2. C  3. B  4. D  5. A (atau satu nomor per baris)"
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg bg-white"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={savingKey || !answerKey.trim()}
                    onClick={handleSaveManualAnswerKey}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingKey ? 'Menyimpan...' : 'Simpan Kunci Master'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Area Upload Foto / File Lembar Jawaban Siswa */}
          <div className="space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.heic,.heif,.avif,.jfif,.bmp,.tif,.tiff,.pdf,.docx,.xlsx,.xlsm,.pptx,.txt,.csv,.html"
              onChange={handleSelectPhoto}
              className="hidden"
            />

            {loadingSheetFile ? (
              <div className="w-full border-2 border-dashed border-emerald-300 bg-emerald-50/40 rounded-xl p-6 text-center">
                <Loader2 className="w-7 h-7 text-emerald-700 animate-spin mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-800">
                  Menyiapkan &amp; mengonversi file lembar jawaban...
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Mendukung foto HEIC iPhone, JPG/PNG/WEBP, PDF, maupun dokumen lainnya
                </p>
              </div>
            ) : !hasLoadedSheet ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-slate-50/70 hover:bg-emerald-50/40 rounded-xl p-6 text-center transition-colors"
              >
                <Camera className="w-8 h-8 text-emerald-700 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-800">
                  Pilih Foto atau File Lembar Jawaban Siswa
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Semua foto (JPG, PNG, HEIC, WEBP, TIFF, BMP, AVIF) serta PDF, Word, Excel
                </p>
              </button>
            ) : photoPreviewUrl ? (
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
                <img
                  src={photoPreviewUrl}
                  alt="Pratinjau lembar ulangan"
                  className="w-full max-h-64 object-contain bg-slate-100"
                />
                <div className="px-3 py-2 bg-white border-t border-slate-200 flex items-center justify-between gap-2 text-xs">
                  <span className="truncate text-slate-600">
                    {sheetFileName || 'Lembar ulangan siap'}
                    {sheetPageCount > 1 ? ` · ${sheetPageCount} halaman` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800 shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Ganti File</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {sheetFileName || 'File lembar jawaban siap'}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {sheetFileKind === 'pdf'
                        ? `Dokumen PDF${sheetPageCount ? ` · ${sheetPageCount} halaman` : ''}`
                        : sheetFileKind === 'document'
                          ? 'Dokumen Jawaban Siap Dibaca'
                          : 'Foto Siap Diperiksa Server'}
                      {sheetFileSize > 0 ? ` · ${Math.max(1, Math.round(sheetFileSize / 1024))} KB` : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Ganti File</span>
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={!hasLoadedSheet || loadingSheetFile || scanning}
              onClick={handleScanExamPhoto}
              className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold disabled:opacity-50 rounded-xl transition-colors ${subjectTheme.solidButton}`}
            >
              {scanning ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Membaca &amp; Mencocokkan Jawaban...</span>
                </>
              ) : (
                <>
                  <FileCheck2 className="w-4 h-4" />
                  <span>
                    {activeKeyItems.length > 0
                      ? `Periksa Lembar dengan Kunci (${activeKeyItems.length} Soal)`
                      : 'Periksa Lembar Ulangan Sekarang'}
                  </span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* KOLOM KANAN: HASIL PENILAIAN & KOREKSI CEPAT */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">2. Hasil Pemeriksaan &amp; Nilai Akhir</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Periksa kembali kecocokan nama siswa dan ubah jawaban atau status tiap nomor bila perlu.
              </p>
            </div>
            {editingRecordId && (
              <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-md">
                Tersimpan di Riwayat
              </span>
            )}
          </div>

          {/* Identitas Siswa */}
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Cocokkan dari Daftar Siswa Kelas
              </label>
              <select
                value={studentId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setStudentId(nextId);
                  const found = classStudents.find((s) => s.id === nextId);
                  if (found) setStudentName(found.name);
                }}
                disabled={!classId || classStudents.length === 0}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-50"
              >
                <option value="">
                  {!classId
                    ? '-- Pilih Kelas dahulu (opsional) --'
                    : classStudents.length === 0
                      ? 'Belum ada siswa di kelas ini'
                      : '-- Pilih Nama Siswa --'}
                </option>
                {classStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Siswa (Terbaca / Manual) *
              </label>
              <input
                type="text"
                maxLength={80}
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Nama siswa yang mengerjakan"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* Kartu Nilai Akhir & Status KKM */}
          <div
            className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              liveStats.passedKkm
                ? 'bg-emerald-50/80 border-emerald-200'
                : 'bg-amber-50/80 border-amber-200'
            }`}
          >
            <div>
              <span className="text-xs font-medium text-slate-600 block">Nilai Akhir Ulangan</span>
              <div className="flex items-baseline gap-3 mt-0.5">
                <span className="text-3xl font-bold text-slate-900 tabular-nums">
                  {liveStats.score}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-bold ${
                    liveStats.passedKkm ? 'text-emerald-800' : 'text-rose-700'
                  }`}
                >
                  {liveStats.passedKkm ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      <span>Tuntas (≥ KKM {parsedKkm})</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 text-rose-600" />
                      <span>Remedial (&lt; KKM {parsedKkm})</span>
                    </>
                  )}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1 tabular-nums">
                {scoringMode === 'per_question'
                  ? `Rumus: ${liveStats.correct} soal benar × ${parsedPoints} poin (maks. 100)`
                  : `Rumus: (${liveStats.correct} ÷ ${liveStats.total}) × 100`}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-white/90 border border-black/5 rounded-lg px-3 py-2">
                <span className="text-[10px] text-slate-500 block">Benar</span>
                <span className="text-base font-bold text-emerald-700 tabular-nums">
                  {liveStats.correct}
                </span>
              </div>
              <div className="bg-white/90 border border-black/5 rounded-lg px-3 py-2">
                <span className="text-[10px] text-slate-500 block">Salah</span>
                <span className="text-base font-bold text-rose-700 tabular-nums">
                  {liveStats.wrong}
                </span>
              </div>
              <div className="bg-white/90 border border-black/5 rounded-lg px-3 py-2">
                <span className="text-[10px] text-slate-500 block">Kosong</span>
                <span className="text-base font-bold text-slate-700 tabular-nums">
                  {liveStats.blank}
                </span>
              </div>
            </div>
          </div>

          {/* Jika belum ada rincian per nomor, beri input cepat total/benar */}
          {questions.length === 0 ? (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-800">
                  Ringkasan Hitungan Cepat (atau unggah foto di kiri agar terisi otomatis)
                </p>
                <button
                  type="button"
                  onClick={handleAddBlankQuestionRow}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  + Tambah Rincian Per Nomor
                </button>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Total Soal
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={manualTotalQuestions}
                    onChange={(e) => setManualTotalQuestions(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Jumlah Benar
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={manualTotalQuestions}
                    value={manualCorrectCount}
                    onChange={(e) =>
                      setManualCorrectCount(
                        Math.min(manualTotalQuestions, Math.max(0, Number(e.target.value) || 0))
                      )
                    }
                    className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Kosong
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={Math.max(0, manualTotalQuestions - manualCorrectCount)}
                    value={manualBlankCount}
                    onChange={(e) => setManualBlankCount(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 tabular-nums">
                  Rincian Per Nomor Soal ({questions.length} soal
                  {liveStats.needReview > 0 && (
                    <span className="text-amber-700"> · {liveStats.needReview} nomor perlu dicek</span>
                  )}
                  )
                </span>
                <button
                  type="button"
                  onClick={handleAddBlankQuestionRow}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  + Tambah Nomor
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-100 border-b border-slate-200 text-slate-600 font-semibold z-10">
                    <tr>
                      <th className="py-2 px-3 w-12 text-center">No</th>
                      <th className="py-2 px-3">Jawaban Siswa</th>
                      <th className="py-2 px-3">Kunci / Catatan</th>
                      <th className="py-2 px-3 text-right">Status Nilai</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {questions.map((q, idx) => {
                      const needsCheck = q.status === 'perlu_cek';
                      return (
                        <tr
                          key={`${q.number}_${idx}`}
                          className={needsCheck ? 'bg-amber-50/70' : 'hover:bg-slate-50/70'}
                        >
                          <td className="py-2 px-3 text-center font-mono tabular-nums font-bold text-slate-600">
                            {q.number}
                          </td>
                          <td className="py-1.5 px-3">
                            <input
                              type="text"
                              value={q.studentAnswer || ''}
                              onChange={(e) => handleQuestionStudentAnswerChange(idx, e.target.value)}
                              aria-label={`Jawaban siswa nomor ${q.number}`}
                              className="w-24 sm:w-28 px-2 py-1 text-xs font-semibold text-slate-900 bg-white border border-slate-200 focus:border-emerald-500 focus:outline-hidden rounded-md"
                            />
                          </td>
                          <td className="py-2 px-3 text-slate-600">
                            <span className="font-semibold text-slate-800">{q.correctAnswer || '-'}</span>
                            {needsCheck && (
                              <span className="block text-[11px] font-medium text-amber-800">
                                Perlu Cek Manual
                              </span>
                            )}
                            {q.note && (
                              <span className="block text-[11px] text-slate-400">{q.note}</span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-right">
                            <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden">
                              {(
                                [
                                  { id: 'benar', label: 'Benar', active: 'bg-emerald-700 text-white' },
                                  { id: 'salah', label: 'Salah', active: 'bg-rose-600 text-white' },
                                  { id: 'kosong', label: 'Kosong', active: 'bg-slate-600 text-white' },
                                ] as const
                              ).map((btn) => (
                                <button
                                  key={btn.id}
                                  type="button"
                                  onClick={() => handleQuestionStatusChange(idx, btn.id)}
                                  className={`px-2 py-1 text-[11px] font-semibold transition-colors ${
                                    q.status === btn.id
                                      ? btn.active
                                      : 'bg-white text-slate-600 hover:bg-slate-100'
                                  }`}
                                >
                                  {btn.label}
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Catatan Evaluasi Ulangan (Opsional)
            </label>
            <textarea
              rows={2}
              maxLength={600}
              value={summaryNote}
              onChange={(e) => setSummaryNote(e.target.value)}
              placeholder="Catatan hasil ulangan siswa atau bagian yang perlu diulang..."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveRecord(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Menyimpan...' : 'Simpan ke Riwayat'}</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveRecord(true)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold disabled:opacity-50 rounded-lg ${subjectTheme.solidButton}`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>{saving ? 'Menyimpan...' : 'Simpan & Masukkan ke Daftar Nilai'}</span>
            </button>
          </div>
        </section>
      </div>

      {/* RIWAYAT PEMERIKSAAN ULANGAN */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Riwayat Pemeriksaan Ulangan</h3>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {examGradings.length} lembar ulangan tersimpan
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Cari siswa atau judul ulangan..."
              className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white w-48"
            />
            <select
              value={historyClassFilter}
              onChange={(e) => setHistoryClassFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="ALL">Semua Kelas</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Kelas {c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={filteredHistory.length === 0}
              onClick={handleExportHistoryCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh CSV</span>
            </button>
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Belum ada hasil pemeriksaan ulangan yang tersimpan.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100/70 text-slate-600 font-semibold">
                  <th className="py-2.5 px-4">Tanggal</th>
                  <th className="py-2.5 px-4">Siswa</th>
                  <th className="py-2.5 px-4">Kelas</th>
                  <th className="py-2.5 px-4">Ulangan &amp; Mapel</th>
                  <th className="py-2.5 px-3 text-center">Benar / Soal</th>
                  <th className="py-2.5 px-3 text-center">Nilai</th>
                  <th className="py-2.5 px-4">Ketuntasan</th>
                  <th className="py-2.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-mono text-slate-600 whitespace-nowrap">
                      {formatIndonesianDate(rec.date)}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{rec.studentName}</td>
                    <td className="py-2.5 px-4 text-slate-700">{rec.className || '-'}</td>
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-slate-900">{rec.examTitle}</div>
                      <div className="text-[11px] text-slate-500">{rec.subject}</div>
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono tabular-nums text-slate-700">
                      {rec.correctCount} / {rec.totalQuestions}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono tabular-nums font-bold text-slate-900">
                      {rec.score}
                    </td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`font-semibold ${
                          rec.passedKkm ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {rec.passedKkm ? `Tuntas (KKM ${rec.kkm})` : `Remedial (< ${rec.kkm})`}
                      </span>
                      {rec.savedAssessmentId && (
                        <span className="block text-[10px] text-slate-500">Masuk Daftar Nilai</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleLoadHistoryRecord(rec)}
                        className="px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-md"
                      >
                        Buka
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === rec.id}
                        onClick={() => handleDeleteHistory(rec.id)}
                        aria-label={`Hapus hasil ${rec.studentName}`}
                        className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-40 align-middle"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
