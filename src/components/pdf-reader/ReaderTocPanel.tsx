import { BookOpen, FileText, X } from 'lucide-react';
import { parseStartPageFromRange } from '../../lib/pdfClient';
import { type ReaderTocProps } from './pdfReaderHelpers';

export function ReaderTocPanel({
  book,
  chapters,
  goToPage,
  numPages,
  onClose,
  onUseInJournal,
  readerKind,
  setShowToc,
  theme,
}: ReaderTocProps) {
  return (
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
  );
}
