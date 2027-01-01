import { useState } from 'react';
import type * as React from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { auth } from '../../lib/firebase';
import { saveExamAnswerKey } from '../../lib/firestoreService';
import { prepareUniversalExamFile } from './examFilePrep';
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


export interface UseAnswerKeyUploadParams {
  uid: string;
  activeSubject: string;
  subjectKeys: ExamAnswerKey[];
  examTitle: string;
  setExamTitle: Dispatch<SetStateAction<string>>;
  setQuestionCountHintInput: Dispatch<SetStateAction<string>>;
  setManualTotalQuestions: Dispatch<SetStateAction<number>>;
  setErrorMsg: Dispatch<SetStateAction<string | null>>;
  setNoticeMsg: Dispatch<SetStateAction<string | null>>;
  setAnswerKey: Dispatch<SetStateAction<string>>;
  setActiveKeyItems: Dispatch<SetStateAction<ExamAnswerKeyItem[]>>;
  setActiveKeyFileName: Dispatch<SetStateAction<string>>;
  setActiveKeyId: Dispatch<SetStateAction<string>>;
  onRefreshAll: () => Promise<void>;
  userClearedKeyRef: { current: boolean };
}

export function useAnswerKeyUpload(params: UseAnswerKeyUploadParams) {
  const {
    uid, activeSubject, subjectKeys, examTitle, setExamTitle, setQuestionCountHintInput,
    setManualTotalQuestions, setErrorMsg, setNoticeMsg, setAnswerKey, setActiveKeyItems,
    setActiveKeyFileName, setActiveKeyId, onRefreshAll, userClearedKeyRef,
  } = params;
  const [uploadingKey, setUploadingKey] = useState(false);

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

  return { uploadingKey, handleUploadAnswerKey };
}
