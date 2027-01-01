import { useEffect, useMemo, useRef, useState } from 'react';
import type * as React from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { auth } from '../../lib/firebase';
import { deleteExamAnswerKey, saveExamAnswerKey } from '../../lib/firestoreService';
import { parseClientAnswerKeyText, prepareUniversalExamFile } from './examFilePrep';
import type { ExamAnswerKey, ExamAnswerKeyItem } from '../../types/pai';

interface ParseKeyApiResponse {
  result?: {
    detectedTitle: string;
    totalQuestions: number;
    items: ExamAnswerKeyItem[];
    formattedKeyText: string;
  };
  error?: string;
}

interface UseAnswerKeyManagerParams {
  uid: string;
  activeSubject: string;
  examAnswerKeys: ExamAnswerKey[];
  examTitle: string;
  questionCountHintInput: string;
  setExamTitle: Dispatch<SetStateAction<string>>;
  setQuestionCountHintInput: Dispatch<SetStateAction<string>>;
  setManualTotalQuestions: Dispatch<SetStateAction<number>>;
  setErrorMsg: Dispatch<SetStateAction<string | null>>;
  setNoticeMsg: Dispatch<SetStateAction<string | null>>;
  onRefreshAll: () => Promise<void>;
}

export function useAnswerKeyManager({
  uid,
  activeSubject,
  examAnswerKeys,
  examTitle,
  questionCountHintInput,
  setExamTitle,
  setQuestionCountHintInput,
  setManualTotalQuestions,
  setErrorMsg,
  setNoticeMsg,
  onRefreshAll,
}: UseAnswerKeyManagerParams) {
const prevSubjectRef = useRef<string>(activeSubject);
const userClearedKeyRef = useRef<boolean>(false);

const [answerKey, setAnswerKey] = useState('');

// State Master Kunci Jawaban (otomatis dibawa)
const [activeKeyId, setActiveKeyId] = useState<string>('');
const [activeKeyItems, setActiveKeyItems] = useState<ExamAnswerKeyItem[]>([]);
const [activeKeyFileName, setActiveKeyFileName] = useState<string>('');
const [uploadingKey, setUploadingKey] = useState(false);
const [savingKey, setSavingKey] = useState(false);
const [deletingKeyId, setDeletingKeyId] = useState<string | null>(null);
const [showKeyEditor, setShowKeyEditor] = useState(false);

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
}, [activeSubject, subjectKeys, examAnswerKeys, activeKeyId, answerKey, examTitle, questionCountHintInput, setManualTotalQuestions, setQuestionCountHintInput]);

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

return {
  activeKeyFileName,
  activeKeyId,
  activeKeyItems,
  answerKey,
  deletingKeyId,
  handleDeleteActiveAnswerKey,
  handleManualKeyTextChange,
  handleSaveManualAnswerKey,
  handleSelectSavedKeyId,
  handleUploadAnswerKey,
  savingKey,
  setActiveKeyId,
  setActiveKeyItems,
  setAnswerKey,
  setShowKeyEditor,
  showKeyEditor,
  subjectKeys,
  uploadingKey,
};
}
