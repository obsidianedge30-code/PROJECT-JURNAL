import { useState } from 'react';
import type * as React from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { prepareUniversalExamFile } from './examFilePrep';

interface UseExamSheetParams {
  setErrorMsg: Dispatch<SetStateAction<string | null>>;
  setNoticeMsg: Dispatch<SetStateAction<string | null>>;
}

export function useExamSheet({
  setErrorMsg,
  setNoticeMsg,
}: UseExamSheetParams) {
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

return {
  handleSelectPhoto,
  loadingSheetFile,
  photoPreviewUrl,
  setPhotoPreviewUrl,
  setSheetBase64,
  setSheetFileKind,
  setSheetFileName,
  setSheetFileSize,
  setSheetMimeType,
  setSheetPageCount,
  setSheetPageImages,
  setSheetTextFallback,
  sheetBase64,
  sheetFileKind,
  sheetFileName,
  sheetFileSize,
  sheetMimeType,
  sheetPageCount,
  sheetPageImages,
  sheetTextFallback,
};
}
