import type { Dispatch, SetStateAction } from 'react';
import { deleteExamAnswerKey, saveExamAnswerKey } from '../../lib/firestoreService';
import { parseClientAnswerKeyText } from './examFilePrep';
import type { ExamAnswerKey, ExamAnswerKeyItem } from '../../types/pai';

export interface UseAnswerKeySaveActionsParams {
  uid: string;
  activeSubject: string;
  examAnswerKeys: ExamAnswerKey[];
  subjectKeys: ExamAnswerKey[];
  examTitle: string;
  answerKey: string;
  activeKeyItems: ExamAnswerKeyItem[];
  activeKeyId: string;
  activeKeyFileName: string;
  setSavingKey: Dispatch<SetStateAction<boolean>>;
  deletingKeyId: string | null;
  setDeletingKeyId: Dispatch<SetStateAction<string | null>>;
  setAnswerKey: Dispatch<SetStateAction<string>>;
  setActiveKeyId: Dispatch<SetStateAction<string>>;
  setActiveKeyItems: Dispatch<SetStateAction<ExamAnswerKeyItem[]>>;
  setActiveKeyFileName: Dispatch<SetStateAction<string>>;
  setShowKeyEditor: Dispatch<SetStateAction<boolean>>;
  setErrorMsg: Dispatch<SetStateAction<string | null>>;
  setNoticeMsg: Dispatch<SetStateAction<string | null>>;
  onRefreshAll: () => Promise<void>;
  userClearedKeyRef: { current: boolean };
}

export function useAnswerKeySaveActions(params: UseAnswerKeySaveActionsParams) {
  const {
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
  } = params;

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

  return { handleDeleteActiveAnswerKey, handleSaveManualAnswerKey };
}
