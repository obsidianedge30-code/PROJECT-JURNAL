import { Download, FolderOpen, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { type ReaderTopBarProps } from './pdfReaderHelpers';

export function ReaderTopBar({
  blobUrl,
  book,
  onClose,
  onRequestReattach,
  setShowToc,
  showToc,
  theme,
}: ReaderTopBarProps) {
  return (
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
  );
}
