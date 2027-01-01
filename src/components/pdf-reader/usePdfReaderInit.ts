import { useEffect } from 'react';
import type { Dispatch, RefObject, SetStateAction } from 'react';
import type * as pdfjsLib from 'pdfjs-dist';
import { auth } from '../../lib/firebase';
import { closePdfDocument, openPdfDocumentFromBlob } from '../../lib/pdfClient';
import type { Textbook } from '../../types/pai';
import type { ReaderKind } from './pdfReaderHelpers';

export interface UsePdfReaderInitParams {
  readerKind: ReaderKind;
  pdfBlob: Blob | null;
  book: Textbook;
  renderTaskRef: RefObject<pdfjsLib.RenderTask | null>;
  setPdfDoc: Dispatch<SetStateAction<pdfjsLib.PDFDocumentProxy | null>>;
  setNumPages: Dispatch<SetStateAction<number>>;
  setCurrentPage: Dispatch<SetStateAction<number>>;
  setPageInput: Dispatch<SetStateAction<string>>;
  setDocInitError: Dispatch<SetStateAction<string | null>>;
  setExtractedTextContent: Dispatch<SetStateAction<string>>;
  setLoadingTextDoc: Dispatch<SetStateAction<boolean>>;
}

export function usePdfReaderInit(params: UsePdfReaderInitParams) {
  const {
    readerKind,
    pdfBlob,
    book,
    renderTaskRef,
    setPdfDoc,
    setNumPages,
    setCurrentPage,
    setPageInput,
    setDocInitError,
    setExtractedTextContent,
    setLoadingTextDoc,
  } = params;

  useEffect(() => {
    let cancelled = false;
    let activeDoc: pdfjsLib.PDFDocumentProxy | null = null;

    setPdfDoc(null);
    setNumPages(0);
    setCurrentPage(1);
    setPageInput('1');
    setDocInitError(null);
    setExtractedTextContent('');

    if (readerKind === 'pdf') {
      if (!pdfBlob) return undefined;

      (async () => {
        try {
          const doc = await openPdfDocumentFromBlob(pdfBlob);
          if (cancelled) {
            await closePdfDocument(doc);
            return;
          }
          activeDoc = doc;
          setPdfDoc(doc);
          setNumPages(doc.numPages);
        } catch (err) {
          if (!cancelled) {
            setDocInitError(
              err instanceof Error ? err.message : 'Dokumen PDF gagal dibuka.'
            );
          }
        }
      })();
    } else if (readerKind === 'text') {
      setLoadingTextDoc(true);
      (async () => {
        try {
          const lower = (book.fileName || '').toLowerCase();
          if (pdfBlob && /\.(txt|csv|tsv|md|html?)$/i.test(lower)) {
            const plain = await pdfBlob.text();
            if (!cancelled && plain.trim()) {
              setExtractedTextContent(plain);
              setLoadingTextDoc(false);
              return;
            }
          }

          const token = await auth.currentUser?.getIdToken().catch(() => null);
          if (token) {
            const res = await fetch(`/api/textbooks/${encodeURIComponent(book.id)}/text`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) {
              const payload = (await res.json()) as { text?: string };
              if (!cancelled && payload.text) {
                setExtractedTextContent(payload.text);
                setLoadingTextDoc(false);
                return;
              }
            }
          }

          if (!cancelled) {
            setExtractedTextContent(
              'Pratinjau teks untuk dokumen ini belum tersedia di server. Gunakan tombol Unduh File di atas untuk membuka file aslinya.'
            );
          }
        } catch {
          if (!cancelled) {
            setDocInitError('Gagal memuat isi teks dokumen. Anda tetap dapat mengunduh file asli.');
          }
        } finally {
          if (!cancelled) setLoadingTextDoc(false);
        }
      })();
    }

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }
      if (activeDoc) {
        void closePdfDocument(activeDoc);
      }
    };
  }, [
    pdfBlob, readerKind, book.id, book.fileName, renderTaskRef,
    setPdfDoc, setNumPages, setCurrentPage, setPageInput, setDocInitError,
    setExtractedTextContent, setLoadingTextDoc,
  ]);
}
