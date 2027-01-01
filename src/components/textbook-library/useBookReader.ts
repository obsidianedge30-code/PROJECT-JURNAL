import { useEffect, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { auth } from '../../lib/firebase';
import { deleteTextbookAndChapters } from '../../lib/firestoreService';
import {
  deletePdfFromLocalCache,
  getPdfFromLocalCache,
  savePdfToLocalCache,
} from '../../lib/pdfLocalCache';
import type { Textbook } from '../../types/pai';
import { parseResponseSafely, type BookFeedback } from './textbookHelpers';

interface UseBookReaderParams {
  uid: string;
  setFeedback: Dispatch<SetStateAction<BookFeedback | null>>;
  onRefreshAll: () => Promise<void>;
}

import { useBookReattach } from './useBookReattach';

export function useBookReader({
  uid,
  setFeedback,
  onRefreshAll,
}: UseBookReaderParams) {

// Embedded Reader state
const [readerBook, setReaderBook] = useState<Textbook | null>(null);
const [readerBlob, setReaderBlob] = useState<Blob | null>(null);
const [readerUrl, setReaderUrl] = useState<string | null>(null);
const [readerLoading, setReaderLoading] = useState(false);
const [readerMissingFile, setReaderMissingFile] = useState(false);
const [readerError, setReaderError] = useState<string | null>(null);

const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

const [deletingId, setDeletingId] = useState<string | null>(null);



useEffect(() => {
  return () => {
    if (readerUrl) {
      URL.revokeObjectURL(readerUrl);
    }
  };
}, [readerUrl]);

const closeReader = () => {
  if (readerUrl) {
    URL.revokeObjectURL(readerUrl);
  }
  setReaderBook(null);
  setReaderBlob(null);
  setReaderUrl(null);
  setReaderLoading(false);
  setReaderMissingFile(false);
  setReaderError(null);
};

const openBookReader = async (book: Textbook) => {
  if (readerUrl) {
    URL.revokeObjectURL(readerUrl);
    setReaderUrl(null);
  }
  setReaderBook(book);
  setReaderBlob(null);
  setReaderLoading(true);
  setReaderMissingFile(false);
  setReaderError(null);

  try {
    const cachedBlob = await getPdfFromLocalCache(book.id);
    if (cachedBlob) {
      setReaderBlob(cachedBlob);
      setReaderUrl(URL.createObjectURL(cachedBlob));
      setReaderLoading(false);
      return;
    }

    const token = await auth.currentUser?.getIdToken();
    if (!token) {
      setReaderError('Sesi masuk tidak ditemukan. Silakan masuk ulang untuk membuka dokumen.');
      setReaderLoading(false);
      return;
    }

    const res = await fetch(`/api/textbooks/${encodeURIComponent(book.id)}/file`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.status === 404) {
      setReaderMissingFile(true);
      setReaderLoading(false);
      return;
    }

    if (!res.ok) {
      const errData = await parseResponseSafely<{ error?: string }>(res);
      setReaderError(errData.error || 'Gagal memuat file bahan ajar.');
      setReaderLoading(false);
      return;
    }

    const blob = await res.blob();
    await savePdfToLocalCache(book.id, blob);
    setReaderBlob(blob);
    setReaderUrl(URL.createObjectURL(blob));
  } catch {
    setReaderError('Terjadi kendala saat membuka file bahan ajar.');
  } finally {
    setReaderLoading(false);
  }
};

const { reattachingBookId, reattachInputRef, triggerReattach, handleReattachFileSelected } =
  useBookReattach({
    setFeedback,
    readerBook,
    readerUrl,
    setReaderBlob,
    setReaderUrl,
    setReaderMissingFile,
    setReaderError,
  });

const handleDeleteBook = async (book: Textbook) => {
  if (deletingId) return;
  setDeletingId(book.id);
  setFeedback(null);
  try {
    await deleteTextbookAndChapters(uid, book.id);
    await deletePdfFromLocalCache(book.id);
    const token = await auth.currentUser?.getIdToken().catch(() => null);
    if (token) {
      await fetch(`/api/textbooks/${encodeURIComponent(book.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => undefined);
    }
    if (readerBook?.id === book.id) {
      closeReader();
    }
    setConfirmDeleteId(null);
    await onRefreshAll();
    setFeedback({
      type: 'success',
      message: `Buku "${book.title}" beserta daftar bab terkait telah dihapus.`,
    });
  } catch (err) {
    setFeedback({
      type: 'error',
      message:
        err instanceof Error ? err.message : 'Gagal menghapus data buku ajar dari database.',
    });
  } finally {
    setDeletingId(null);
  }
};

return {
  readerBook,
  readerBlob,
  readerUrl,
  readerLoading,
  readerMissingFile,
  readerError,
  reattachingBookId,
  confirmDeleteId,
  setConfirmDeleteId,
  deletingId,
  reattachInputRef,
  closeReader,
  openBookReader,
  triggerReattach,
  handleReattachFileSelected,
  handleDeleteBook,
};
}
