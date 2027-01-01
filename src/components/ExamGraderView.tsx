import { useEffect, useMemo, useRef, useState } from 'react';
import {
  GraduationCap,
  Plus,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import { downloadCsv } from '../lib/csvExport';
import {
  createAssessment,
  deleteExamAnswerKey,
  deleteExamGrading,
  saveExamAnswerKey,
  saveExamGrading,
  saveStudentGradesBatch,
} from '../lib/firestoreService';
import { getSubjectTheme } from '../lib/subjectTheme';
import {
  computeExamScore,
  extractMcqLetterClient,
  parseClientAnswerKeyText,
  prepareUniversalExamFile,
} from './exam-grader/examFilePrep';
import { ExamGraderHistory } from './exam-grader/ExamGraderHistory';
import { ExamGraderLeftPanel } from './exam-grader/ExamGraderLeftPanel';
import { ExamGraderRightPanel } from './exam-grader/ExamGraderRightPanel';
import { getTodayIsoDate } from '../lib/validation';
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
        <ExamGraderLeftPanel
          activeKeyFileName={activeKeyFileName}
          activeKeyId={activeKeyId}
          activeKeyItems={activeKeyItems}
          activeSubject={activeSubject}
          answerKey={answerKey}
          classId={classId}
          classes={classes}
          date={date}
          deletingKeyId={deletingKeyId}
          examAnswerKeys={examAnswerKeys}
          examTitle={examTitle}
          fileInputRef={fileInputRef}
          handleDeleteActiveAnswerKey={handleDeleteActiveAnswerKey}
          handleManualKeyTextChange={handleManualKeyTextChange}
          handleSaveManualAnswerKey={handleSaveManualAnswerKey}
          handleScanExamPhoto={handleScanExamPhoto}
          handleSelectPhoto={handleSelectPhoto}
          handleSelectSavedKeyId={handleSelectSavedKeyId}
          handleUploadAnswerKey={handleUploadAnswerKey}
          hasLoadedSheet={hasLoadedSheet}
          keyFileInputRef={keyFileInputRef}
          kkmInput={kkmInput}
          loadingSheetFile={loadingSheetFile}
          onSelectClass={onSelectClass}
          photoPreviewUrl={photoPreviewUrl}
          pointsInput={pointsInput}
          questionCountHintInput={questionCountHintInput}
          savingKey={savingKey}
          scanning={scanning}
          scoringMode={scoringMode}
          setClassId={setClassId}
          setDate={setDate}
          setExamTitle={setExamTitle}
          setKkmInput={setKkmInput}
          setPointsInput={setPointsInput}
          setQuestionCountHintInput={setQuestionCountHintInput}
          setScoringMode={setScoringMode}
          setShowKeyEditor={setShowKeyEditor}
          setStudentId={setStudentId}
          sheetFileKind={sheetFileKind}
          sheetFileName={sheetFileName}
          sheetFileSize={sheetFileSize}
          sheetPageCount={sheetPageCount}
          showKeyEditor={showKeyEditor}
          subjectKeys={subjectKeys}
          subjectTheme={subjectTheme}
          uploadingKey={uploadingKey}
        />
        <ExamGraderRightPanel
          classId={classId}
          classStudents={classStudents}
          editingRecordId={editingRecordId}
          handleAddBlankQuestionRow={handleAddBlankQuestionRow}
          handleQuestionStatusChange={handleQuestionStatusChange}
          handleQuestionStudentAnswerChange={handleQuestionStudentAnswerChange}
          handleSaveRecord={handleSaveRecord}
          liveStats={liveStats}
          manualBlankCount={manualBlankCount}
          manualCorrectCount={manualCorrectCount}
          manualTotalQuestions={manualTotalQuestions}
          parsedKkm={parsedKkm}
          parsedPoints={parsedPoints}
          questions={questions}
          saving={saving}
          scoringMode={scoringMode}
          setManualBlankCount={setManualBlankCount}
          setManualCorrectCount={setManualCorrectCount}
          setManualTotalQuestions={setManualTotalQuestions}
          setStudentId={setStudentId}
          setStudentName={setStudentName}
          setSummaryNote={setSummaryNote}
          studentId={studentId}
          studentName={studentName}
          subjectTheme={subjectTheme}
          summaryNote={summaryNote}
        />
      </div>
      <ExamGraderHistory
        classes={classes}
        deletingId={deletingId}
        examGradings={examGradings}
        filteredHistory={filteredHistory}
        handleDeleteHistory={handleDeleteHistory}
        handleExportHistoryCsv={handleExportHistoryCsv}
        handleLoadHistoryRecord={handleLoadHistoryRecord}
        historyClassFilter={historyClassFilter}
        historySearch={historySearch}
        setHistoryClassFilter={setHistoryClassFilter}
        setHistorySearch={setHistorySearch}
      />
    </div>
  );
}
