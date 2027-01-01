import { useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { auth } from '../../lib/firebase';
import { closePdfDocument, openPdfDocumentFromBlob } from '../../lib/pdfClient';
import { savePdfToLocalCache } from '../../lib/pdfLocalCache';
import type { Textbook } from '../../types/pai';
import {
  isPdfDocument,
  isSupportedBookFile,
  MAX_FILE_BYTES,
  uploadFileInChunks,
  type BookFeedback,
} from './textbookHelpers';

export interface UseBookReattachParams {
  setFeedback: Dispatch<SetStateAction<BookFeedback | null>>;
  readerBook: Textbook | null;
  readerUrl: string | null;
  setReaderBlob: Dispatch<SetStateAction<Blob | null>>;
  setReaderUrl: Dispatch<SetStateAction<string | null>>;
  setReaderMissingFile: Dispatch<SetStateAction<boolean>>;
  setReaderError: Dispatch<SetStateAction<string | null>>;
}

export function useBookReattach(params: UseBookReattachParams) {
  const {
    setFeedback,
    readerBook,
    readerUrl,
    setReaderBlob,
    setReaderUrl,
    setReaderMissingFile,
    setReaderError,
  } = params;

  const [reattachingBookId, setReattachingBookId] = useState<string | null>(null);
  const reattachInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingReattachBook, setPendingReattachBook] = useState<Textbook | null>(null);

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

  return {
    reattachingBookId,
    reattachInputRef,
    triggerReattach,
    handleReattachFileSelected,
  };
}
