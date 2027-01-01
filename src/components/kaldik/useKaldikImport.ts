import { useState } from 'react';
import type { Dispatch, RefObject, SetStateAction } from 'react';
import { auth } from '../../lib/firebase';
import { saveKaldikEventsBulk } from '../../lib/firestoreService';
import { extractPdfMetadataAndText } from '../../lib/pdfClient';
import { fileToBase64, type ParsedPreviewState } from './kaldikHelpers';
import type { KaldikCategory } from '../../types/pai';

interface UseKaldikImportParams {
  fileInputRef: RefObject<HTMLInputElement | null>;
  onRefreshAll: () => Promise<void>;
  selectedYear: string;
  setSelectedYear: Dispatch<SetStateAction<string>>;
  uid: string;
}

export function useKaldikImport({
  fileInputRef,
  onRefreshAll,
  selectedYear,
  setSelectedYear,
  uid,
}: UseKaldikImportParams) {

const [dragActive, setDragActive] = useState(false);
const [parsingFile, setParsingFile] = useState(false);
const [parsingFileName, setParsingFileName] = useState('');
const [parseError, setParseError] = useState<string | null>(null);
const [preview, setPreview] = useState<ParsedPreviewState | null>(null);
const [replaceExistingOnSave, setReplaceExistingOnSave] = useState(true);
const [savingBulk, setSavingBulk] = useState(false);
const [feedback, setFeedback] = useState<string | null>(null);

const handleFileSelected = async (file: File | undefined) => {
  if (!file) return;
  setParseError(null);
  setFeedback(null);

  if (file.size > 18 * 1024 * 1024) {
    setParseError('Ukuran file maksimal 18 MB.');
    return;
  }

  const currentUser = auth.currentUser;
  if (!currentUser) {
    setParseError('Sesi masuk tidak ditemukan. Silakan muat ulang halaman.');
    return;
  }

  setParsingFile(true);
  setParsingFileName(file.name);
  try {
    let extractedTextFallback = '';
    let extractedPageImages: Array<{ pageNum: number; base64Jpeg: string }> = [];
    const isPdfFile =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (isPdfFile) {
      const pdfMeta = await extractPdfMetadataAndText(file, 100000, 14);
      extractedTextFallback = pdfMeta.extractedText;
      extractedPageImages = pdfMeta.pageImages;
    }

    const token = await currentUser.getIdToken();
    const dataBase64 = await fileToBase64(file);

    const response = await fetch('/api/kaldik/parse', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        fileName: file.name,
        mimeType: file.type || '',
        dataBase64,
        academicYearHint: selectedYear,
        extractedTextFallback,
        extractedPageImages,
      }),
    });

    const rawText = await response.text();
    let payload: {
      error?: string;
      academicYear?: string;
      sourceTitle?: string;
      summary?: string;
      events?: Array<{
        title: string;
        startDate: string;
        endDate: string;
        category: KaldikCategory;
        semester: 'Ganjil' | 'Genap';
        notes?: string;
      }>;
    } = {};
    try {
      payload = rawText ? (JSON.parse(rawText) as typeof payload) : {};
    } catch {
      throw new Error(
        response.status === 504
          ? 'Waktu pembacaan file Kaldik habis. Coba unggah ulang atau gunakan gambar/PDF yang lebih ringkas.'
          : 'Respons server pembaca Kaldik tidak dapat dibaca.'
      );
    }

    if (!response.ok) {
      throw new Error(payload.error || 'Gagal membaca dokumen Kaldik.');
    }

    const rawEvents = payload.events || [];
    setPreview({
      academicYear: payload.academicYear || selectedYear,
      sourceTitle: payload.sourceTitle || file.name,
      summary: payload.summary || '',
      fileName: file.name,
      events: rawEvents.map((ev, idx) => ({
        localId: `${Date.now()}_${idx}`,
        title: ev.title,
        startDate: ev.startDate,
        endDate: ev.endDate || ev.startDate,
        category: ev.category,
        semester: ev.semester,
        notes: ev.notes || '',
      })),
    });
  } catch (err) {
    setParseError(
      err instanceof Error ? err.message : 'Terjadi kendala saat membaca file kalender pendidikan.'
    );
  } finally {
    setParsingFile(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }
};

const handleSaveParsedPreview = async () => {
  if (!preview || preview.events.length === 0) return;
  setSavingBulk(true);
  setParseError(null);
  setFeedback(null);
  try {
    const targetYear = preview.academicYear.trim() || selectedYear;
    const itemsToSave = preview.events
      .filter((ev) => ev.title.trim() && /^\d{4}-\d{2}-\d{2}$/.test(ev.startDate))
      .map((ev) => ({
        academicYear: targetYear,
        semester: ev.semester,
        title: ev.title.trim(),
        startDate: ev.startDate,
        endDate: ev.endDate >= ev.startDate ? ev.endDate : ev.startDate,
        category: ev.category,
        notes: ev.notes.trim(),
        sourceFile: preview.fileName,
      }));

    await saveKaldikEventsBulk(
      uid,
      itemsToSave,
      replaceExistingOnSave ? targetYear : undefined
    );
    await onRefreshAll();
    setSelectedYear(targetYear);
    setPreview(null);
    setFeedback(
      `${itemsToSave.length} agenda Kalender Pendidikan dari "${preview.fileName}" berhasil disimpan dan ditampilkan di kalender.`
    );
  } catch (err) {
    setParseError(
      err instanceof Error ? err.message : 'Gagal menyimpan hasil Kaldik ke database.'
    );
  } finally {
    setSavingBulk(false);
  }
};

return {
    dragActive,
    feedback,
    handleFileSelected,
    handleSaveParsedPreview,
    parseError,
    parsingFile,
    parsingFileName,
    preview,
    replaceExistingOnSave,
    savingBulk,
    setDragActive,
    setFeedback,
    setPreview,
    setReplaceExistingOnSave,
  };
}
