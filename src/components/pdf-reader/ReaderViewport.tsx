import { BookOpen, Download, FolderOpen, Loader2 } from 'lucide-react';
import { type ReaderViewportProps } from './pdfReaderHelpers';

export function ReaderViewport({
  blobUrl,
  book,
  canvasRef,
  combinedError,
  extractedTextContent,
  loading,
  loadingTextDoc,
  missingFile,
  onRequestReattach,
  pdfDoc,
  readerKind,
  renderingPage,
  theme,
  viewportWrapRef,
  zoom,
}: ReaderViewportProps) {
  return (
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
  );
}
