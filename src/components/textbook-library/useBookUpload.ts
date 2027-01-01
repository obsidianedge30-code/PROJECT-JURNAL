import { useEffect, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { auth } from '../../lib/firebase';
import { extractPdfMetadataAndText, type PdfPageImage } from '../../lib/pdfClient';
import { generateSafeId } from '../../lib/validation';
import {
  isPdfDocument,
  isSupportedBookFile,
  MAX_FILE_BYTES,
  parseResponseSafely,
  uploadFileInChunks,
  type BookFeedback,
  type UploadTextbookApiResponse,
} from './textbookHelpers';

interface UseBookUploadParams {
  uid: string;
  subjects: string[];
  setExpandedBookIds: Dispatch<SetStateAction<Record<string, boolean>>>;
  setFeedback: Dispatch<SetStateAction<BookFeedback | null>>;
  onRefreshAll: () => Promise<void>;
}

import { persistAnalyzedTextbook } from './bookUploadPersist';

export function useBookUpload({
  uid,
  subjects,
  setExpandedBookIds,
  setFeedback,
  onRefreshAll,
}: UseBookUploadParams) {

const [uploadSubject, setUploadSubject] = useState<string>(subjects[0] || '');
const [uploadGrade, setUploadGrade] = useState<'auto' | '7' | '8' | '9'>('auto');
const [uploading, setUploading] = useState(false);
const [uploadStage, setUploadStage] = useState<string>('');
const [isDragActive, setIsDragActive] = useState(false);

const uploadInputRef = useRef<HTMLInputElement | null>(null);

useEffect(() => {
  if (subjects.length > 0 && !subjects.includes(uploadSubject)) {
    setUploadSubject(subjects[0]);
  }
}, [subjects, uploadSubject]);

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

    await persistAnalyzedTextbook({
      uid, bookId, file, resolvedSubject, uploadGrade, payload, numPages,
      setUploadStage, setFeedback, setExpandedBookIds, onRefreshAll,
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

return {
  uploadSubject,
  setUploadSubject,
  uploadGrade,
  setUploadGrade,
  uploading,
  uploadStage,
  isDragActive,
  setIsDragActive,
  uploadInputRef,
  handleUploadBookFile,
};
}
