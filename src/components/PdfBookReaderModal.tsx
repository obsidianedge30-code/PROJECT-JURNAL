import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  FolderOpen,
  Loader2,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type * as pdfjsLib from 'pdfjs-dist';
import { auth } from '../lib/firebase';
import {
  closePdfDocument,
  openPdfDocumentFromBlob,
  parseStartPageFromRange,
} from '../lib/pdfClient';
import type { SubjectTheme } from '../lib/subjectTheme';
import type { CurriculumItem, Textbook } from '../types/pai';

interface PdfBookReaderModalProps {
  book: Textbook;
  chapters: CurriculumItem[];
  theme: SubjectTheme;
  pdfBlob: Blob | null;
  blobUrl: string | null;
  loading: boolean;
  missingFile: boolean;
  error: string | null;
  onClose: () => void;
  onRequestReattach: () => void;
  onUseInJournal: (chapter: CurriculumItem) => void;
}

type ReaderKind = 'pdf' | 'image' | 'text';

function detectReaderKind(fileName: string, blob?: Blob | null): ReaderKind {
  const lower = (fileName || '').toLowerCase();
  const mime = (blob?.type || '').toLowerCase();
  if (lower.endsWith('.pdf') || mime === 'application/pdf') {
    return 'pdf';
  }
  if (
    /\.(png|jpe?g|webp|gif|bmp)$/i.test(lower) ||
    mime.startsWith('image/')
  ) {
    return 'image';
  }
  return 'text';
}

export function PdfBookReaderModal({
  book,
  chapters,
  theme,
  pdfBlob,
  blobUrl,
  loading,
  missingFile,
  error,
  onClose,
  onRequestReattach,
  onUseInJournal,
}: PdfBookReaderModalProps) {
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pembaca Buku Ajar: ${book.title}`}
      className="fixed inset-0 z-50 bg-slate-900/80 flex flex-col"
    >
      {/* Top Bar */}
      <div className="h-14 bg-white border-b border-slate-200 px-3 sm:px-5 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setShowToc((v) => !v)}
            aria-label={showToc ? 'Sembunyikan daftar bab' : 'Tampilkan daftar bab'}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg shrink-0"
          >
            {showToc ? (
              <PanelLeftClose className="w-4 h-4" />
            ) : (
              <PanelLeftOpen className="w-4 h-4" />
            )}
          </button>
          <span
            className={`w-2.5 h-2.5 rounded-xs shrink-0 ${theme.swatchBg}`}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
              {book.title}
            </h3>
            <p className="text-[11px] text-slate-500 truncate">
              {book.subject} · Kelas {book.gradeLevel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {blobUrl && (
            <a
              href={blobUrl}
              download={book.fileName || `${book.title}.pdf`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Unduh File</span>
            </a>
          )}
          <button
            type="button"
            onClick={onRequestReattach}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Ganti / Lampirkan File</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span>Tutup</span>
          </button>
        </div>
      </div>

      {/* Main Split Body */}
      <div className="flex-1 min-h-0 flex relative">
        {/* Collapsible TOC Sidebar */}
        {showToc && (
          <aside className="w-72 sm:w-80 bg-white border-r border-slate-200 overflow-y-auto shrink-0 flex flex-col z-10 absolute inset-y-0 left-0 md:static shadow-lg md:shadow-none">
            <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Daftar Bab &amp; Materi ({chapters.length})
                </p>
                {book.summary && (
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    {book.summary}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowToc(false)}
                aria-label="Tutup panel daftar bab"
                className="md:hidden p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {chapters.length === 0 ? (
                <p className="p-4 text-xs text-slate-500">
                  Belum ada daftar bab tersimpan untuk bahan ajar ini.
                </p>
              ) : (
                chapters.map((ch, idx) => {
                  const targetPage = parseStartPageFromRange(ch.pageRange);
                  return (
                    <div key={ch.id} className="p-3.5 space-y-2 hover:bg-slate-50">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="font-mono font-semibold text-slate-700">
                          {ch.kdCode || `Bab ${idx + 1}`}
                        </span>
                        <span className="font-mono tabular-nums">
                          {ch.pageRange || `${ch.allocationJp} JP`}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-900 leading-snug">
                        {ch.topicTitle}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {readerKind === 'pdf' && targetPage && numPages > 0 && (
                          <button
                            type="button"
                            onClick={() => goToPage(targetPage)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded"
                          >
                            <BookOpen className="w-3 h-3" />
                            <span>Ke Hal. {targetPage}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onUseInJournal(ch);
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded ${theme.softButton}`}
                        >
                          <FileText className="w-3 h-3" />
                          <span>Absensi &amp; Jurnal</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        )}

        {/* Document Viewport */}
        <div className="flex-1 min-w-0 flex flex-col bg-slate-800">
          {/* Controls bar for PDF & Image zoom */}
          {!combinedError && !missingFile && ((readerKind === 'pdf' && pdfDoc && numPages > 0) || (readerKind === 'image' && blobUrl)) && (
            <div className="h-11 bg-slate-900 border-b border-slate-700 px-3 sm:px-5 flex items-center justify-between gap-3 text-xs text-slate-200 shrink-0">
              {readerKind === 'pdf' && numPages > 0 ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => goToPage(currentPage - 1)}
                    aria-label="Halaman sebelumnya"
                    className="p-1.5 rounded hover:bg-slate-700 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const parsed = Number(pageInput);
                      if (Number.isFinite(parsed)) goToPage(parsed);
                    }}
                    className="inline-flex items-center gap-1.5"
                  >
                    <span className="text-slate-400">Hal.</span>
                    <input
                      type="number"
                      min={1}
                      max={numPages}
                      value={pageInput}
                      onChange={(e) => setPageInput(e.target.value)}
                      onBlur={() => {
                        const parsed = Number(pageInput);
                        if (Number.isFinite(parsed)) goToPage(parsed);
                        else setPageInput(String(currentPage));
                      }}
                      aria-label="Nomor halaman"
                      className="w-14 px-2 py-0.5 text-center font-mono text-xs bg-slate-800 border border-slate-600 rounded text-white tabular-nums"
                    />
                    <span className="font-mono text-slate-400 tabular-nums">/ {numPages}</span>
                  </form>
                  <button
                    type="button"
                    disabled={currentPage >= numPages}
                    onClick={() => goToPage(currentPage + 1)}
                    aria-label="Halaman berikutnya"
                    className="p-1.5 rounded hover:bg-slate-700 disabled:opacity-40"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <span className="text-xs text-slate-300 font-mono truncate">{book.fileName}</span>
              )}

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                  aria-label="Perkecil tampilan"
                  className="p-1.5 rounded hover:bg-slate-700"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="font-mono tabular-nums min-w-[46px] text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.15).toFixed(2))))}
                  aria-label="Perbesar tampilan"
                  className="p-1.5 rounded hover:bg-slate-700"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Scroll Container */}
          <div
            ref={viewportWrapRef}
            className="flex-1 overflow-auto p-4 sm:p-6 flex items-start justify-center"
          >
            {loading ? (
              <div className="my-auto text-center space-y-2 text-white p-6">
                <Loader2 className="w-7 h-7 animate-spin mx-auto text-emerald-400" />
                <p className="text-sm font-medium">Memuat file bahan ajar...</p>
              </div>
            ) : missingFile && readerKind !== 'text' ? (
              <div className="my-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 max-w-md text-center space-y-4">
                <BookOpen className="w-9 h-9 text-slate-400 mx-auto" />
                <div className="space-y-1.5">
                  <h4 className="text-base font-bold text-slate-900">
                    File Asli Belum Tersedia di Perangkat Ini
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Daftar seluruh bab, KD, dan IPK dari bahan ajar ini sudah tersimpan aman di akun Anda. Untuk membuka file di perangkat ini, lampirkan kembali file{' '}
                    <span className="font-mono font-semibold">{book.fileName}</span>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onRequestReattach}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${theme.solidButton}`}
                >
                  <FolderOpen className="w-4 h-4" />
                  <span>Pilih &amp; Lampirkan File</span>
                </button>
              </div>
            ) : combinedError ? (
              <div className="my-auto bg-white border border-rose-200 rounded-xl p-6 max-w-md text-center space-y-3">
                <p className="text-sm font-semibold text-rose-800">{combinedError}</p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {blobUrl && (
                    <a
                      href={blobUrl}
                      download={book.fileName || `${book.title}.pdf`}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
                    >
                      <Download className="w-4 h-4" />
                      <span>Unduh File Asli</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={onRequestReattach}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                  >
                    <FolderOpen className="w-4 h-4" />
                    <span>Pilih Ulang File</span>
                  </button>
                </div>
              </div>
            ) : readerKind === 'image' ? (
              blobUrl ? (
                <div className="bg-white p-2 rounded-lg shadow-2xl">
                  <img
                    src={blobUrl}
                    alt={book.title}
                    style={{ width: `${Math.round(720 * zoom)}px`, maxWidth: 'none' }}
                    className="h-auto block rounded"
                  />
                </div>
              ) : null
            ) : readerKind === 'text' ? (
              loadingTextDoc ? (
                <div className="my-auto text-center space-y-2 text-white p-6">
                  <Loader2 className="w-7 h-7 animate-spin mx-auto text-emerald-400" />
                  <p className="text-sm font-medium">Memuat teks dokumen...</p>
                </div>
              ) : (
                <article className="w-full max-w-4xl bg-white rounded-xl shadow-2xl p-6 sm:p-10 text-slate-800 space-y-4">
                  <div className="border-b border-slate-200 pb-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono text-slate-500">{book.fileName}</p>
                      <h4 className="text-base font-bold text-slate-900 mt-0.5">{book.title}</h4>
                    </div>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-700 break-words">
                    {extractedTextContent}
                  </pre>
                </article>
              )
            ) : !pdfDoc ? (
              <div className="my-auto text-center space-y-2 text-white p-6">
                <Loader2 className="w-7 h-7 animate-spin mx-auto text-emerald-400" />
                <p className="text-sm font-medium">Menyiapkan halaman PDF...</p>
              </div>
            ) : (
              <div className="relative bg-white shadow-2xl rounded-sm overflow-hidden">
                {renderingPage && (
                  <div className="absolute top-3 right-3 bg-slate-900/75 text-white px-2.5 py-1 rounded text-[11px] flex items-center gap-1.5">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>Merender...</span>
                  </div>
                )}
                <canvas ref={canvasRef} className="block max-w-none" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
