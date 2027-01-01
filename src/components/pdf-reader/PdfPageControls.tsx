import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import { type PdfPageControlsProps } from './pdfReaderHelpers';

export function PdfPageControls({
  book,
  currentPage,
  goToPage,
  numPages,
  pageInput,
  readerKind,
  setPageInput,
  setZoom,
  zoom,
}: PdfPageControlsProps) {
  return (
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
  );
}
