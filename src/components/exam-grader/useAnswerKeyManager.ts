import { useEffect, useMemo, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { parseClientAnswerKeyText } from './examFilePrep';
import type { ExamAnswerKey, ExamAnswerKeyItem } from '../../types/pai';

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

import { useAnswerKeyUpload } from './useAnswerKeyUpload';

import { useAnswerKeySaveActions } from './useAnswerKeySaveActions';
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

const { handleDeleteActiveAnswerKey, handleSaveManualAnswerKey } = useAnswerKeySaveActions({
  uid,
  activeSubject,
  examAnswerKeys,
  subjectKeys,
  examTitle,
  answerKey,
  activeKeyItems,
  activeKeyId,
  activeKeyFileName,
  setSavingKey,
  deletingKeyId,
  setDeletingKeyId,
  setAnswerKey,
  setActiveKeyId,
  setActiveKeyItems,
  setActiveKeyFileName,
  setShowKeyEditor,
  setErrorMsg,
  setNoticeMsg,
  onRefreshAll,
  userClearedKeyRef,
});

const keyUpload = useAnswerKeyUpload({
  uid, activeSubject, subjectKeys, examTitle, setExamTitle, setQuestionCountHintInput,
  setManualTotalQuestions, setErrorMsg, setNoticeMsg, setAnswerKey, setActiveKeyItems,
  setActiveKeyFileName, setActiveKeyId, onRefreshAll, userClearedKeyRef,
});

return {
  ...keyUpload,
  activeKeyFileName,
  activeKeyId,
  activeKeyItems,
  answerKey,
  deletingKeyId,
  handleDeleteActiveAnswerKey,
  handleManualKeyTextChange,
  handleSaveManualAnswerKey,
  handleSelectSavedKeyId,
  savingKey,
  setActiveKeyId,
  setActiveKeyItems,
  setAnswerKey,
  setShowKeyEditor,
  showKeyEditor,
  subjectKeys,
};
}
