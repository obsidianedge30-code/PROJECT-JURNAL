import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type * as pdfjsLib from 'pdfjs-dist';
import { auth } from '../../lib/firebase';
import {
  closePdfDocument,
  openPdfDocumentFromBlob,
} from '../../lib/pdfClient';
import { detectReaderKind, type UsePdfReaderParams } from './pdfReaderHelpers';

export function usePdfReader({
  book,
  error,
  onClose,
  pdfBlob,
}: UsePdfReaderParams) {
  const readerKind = useMemo(
    () => detectReaderKind(book.fileName, pdfBlob),
    [book.fileName, pdfBlob]
  );
  const [showToc, setShowToc] = useState(true);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [zoom, setZoom] = useState(1.1);
  const [docInitError, setDocInitError] = useState<string | null>(null);
  const [renderingPage, setRenderingPage] = useState(false);

  // State khusus tampilan dokumen Office / Teks
  const [extractedTextContent, setExtractedTextContent] = useState<string>('');
  const [loadingTextDoc, setLoadingTextDoc] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportWrapRef = useRef<HTMLDivElement | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);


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
}, [pdfBlob, readerKind, book.id, book.fileName]);

const renderPage = useCallback(
  async (doc: pdfjsLib.PDFDocumentProxy, pageNum: number, scaleFactor: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (renderTaskRef.current) {
      renderTaskRef.current.cancel();
      renderTaskRef.current = null;
    }

    setRenderingPage(true);
    try {
      const page = await doc.getPage(pageNum);
      const baseViewport = page.getViewport({ scale: 1 });
      const containerWidth = viewportWrapRef.current
        ? Math.max(280, viewportWrapRef.current.clientWidth - 48)
        : 780;
      const fitScale = Math.min(2.4, Math.max(0.5, containerWidth / baseViewport.width));
      const effectiveScale = Math.min(3.2, Math.max(0.4, fitScale * scaleFactor));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const viewport = page.getViewport({ scale: effectiveScale * dpr });
      const cssWidth = Math.floor(viewport.width / dpr);
      const cssHeight = Math.floor(viewport.height / dpr);

      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.width = `${cssWidth}px`;
      canvas.style.height = `${cssHeight}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const task = page.render({
        canvasContext: ctx,
        viewport,
        canvas,
      });
      renderTaskRef.current = task;
      await task.promise;
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name !== 'RenderingCancelledException') {
        setDocInitError('Halaman PDF gagal dirender. Anda tetap dapat mengunduh file asli.');
      }
    } finally {
      setRenderingPage(false);
    }
  },
  []
);

useEffect(() => {
  if (readerKind !== 'pdf' || !pdfDoc || currentPage < 1 || currentPage > numPages) return;
  setPageInput(String(currentPage));
  void renderPage(pdfDoc, currentPage, zoom);
}, [readerKind, pdfDoc, currentPage, numPages, zoom, renderPage]);

useEffect(() => {
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (e.key === 'Escape') {
      onClose();
    } else if (readerKind === 'pdf' && (e.key === 'ArrowRight' || e.key === 'PageDown')) {
      setCurrentPage((p) => (numPages > 0 ? Math.min(numPages, p + 1) : p));
    } else if (readerKind === 'pdf' && (e.key === 'ArrowLeft' || e.key === 'PageUp')) {
      setCurrentPage((p) => Math.max(1, p - 1));
    }
  };
  window.addEventListener('keydown', onKeyDown);
  return () => window.removeEventListener('keydown', onKeyDown);
}, [numPages, onClose, readerKind]);

const goToPage = (target: number) => {
  if (!numPages) return;
  const clamped = Math.max(1, Math.min(numPages, Math.round(target)));
  setCurrentPage(clamped);
  setPageInput(String(clamped));
  if (viewportWrapRef.current) {
    viewportWrapRef.current.scrollTo({ top: 0, behavior: 'smooth' });
  }
};

  const combinedError = error || docInitError;

  return {
    canvasRef,
    combinedError,
    currentPage,
    extractedTextContent,
    goToPage,
    loadingTextDoc,
    numPages,
    pageInput,
    pdfDoc,
    readerKind,
    renderingPage,
    setPageInput,
    setShowToc,
    setZoom,
    showToc,
    viewportWrapRef,
    zoom,
  };
}
