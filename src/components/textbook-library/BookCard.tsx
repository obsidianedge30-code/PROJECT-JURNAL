import { BookChaptersList } from './BookChaptersList';
import { BookOpen, ClipboardList, FolderOpen, Layers, Trash2 } from 'lucide-react';
import { formatFileSize } from './textbookHelpers';
import type { Dispatch, SetStateAction } from 'react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import type { CurriculumItem, LkpdWorksheet, ModulAjar, Textbook } from '../../types/pai';

interface BookCardProps {
  book: Textbook;
  theme: SubjectTheme;
  bookChapters: CurriculumItem[];
  bookLkpds: LkpdWorksheet[];
  bookModuls: ModulAjar[];
  isExpanded: boolean;
  isConfirmDelete: boolean;
  deletingId: string | null;
  reattachingBookId: string | null;
  handleDeleteBook: (book: Textbook) => void;
  onNavigateToLkpd: (options?: { bookId?: string; lkpdId?: string }) => void;
  onNavigateToMateri: () => void;
  onUseInJournal: (item: CurriculumItem) => void;
  setExpandedBookIds: Dispatch<SetStateAction<Record<string, boolean>>>;
  onNavigateToModul: (options?: { bookId?: string; modulId?: string }) => void;
  openBookReader: (book: Textbook) => void;
  setConfirmDeleteId: Dispatch<SetStateAction<string | null>>;
  triggerReattach: (book: Textbook) => void;
}

export function BookCard({
  book,
  theme,
  bookChapters,
  bookLkpds,
  bookModuls,
  isExpanded,
  isConfirmDelete,
  deletingId,
  reattachingBookId,
  handleDeleteBook,
  onNavigateToLkpd,
  onNavigateToMateri,
  onUseInJournal,
  setExpandedBookIds,
  onNavigateToModul,
  openBookReader,
  setConfirmDeleteId,
  triggerReattach,
}: BookCardProps) {
  return (
    <article
      key={book.id}
      className={`bg-white border rounded-xl overflow-hidden ${theme.borderTint}`}
    >
      <div className={`p-5 border-b border-slate-100 ${theme.surfaceTint}`}>
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
              <span className={`inline-flex items-center gap-1.5 font-semibold ${theme.subTextAccent}`}>
                <span
                  className={`w-2 h-2 rounded-xs shrink-0 ${theme.swatchBg}`}
                  aria-hidden="true"
                />
                <span>{book.subject}</span>
              </span>
              <span className="text-slate-300">·</span>
              <span className="font-semibold text-slate-800">Kelas {book.gradeLevel}</span>
              <span className="text-slate-300">·</span>
              <span className="font-mono text-slate-600 tabular-nums">
                {bookChapters.length || book.chapterCount} bab
              </span>
              <span className="text-slate-300">·</span>
              <span className="font-mono text-slate-600 tabular-nums">
                {bookModuls.length} Modul Ajar
              </span>
              <span className="text-slate-300">·</span>
              <span className="font-mono text-slate-600 tabular-nums">
                {bookLkpds.length} LKPD
              </span>
              <span className="text-slate-300">·</span>
              <span className="font-mono text-slate-500 tabular-nums">
                {formatFileSize(book.fileSizeBytes)}
              </span>
            </div>

            <h3 className="text-base sm:text-lg font-bold text-slate-900">
              {book.title}
            </h3>

            <p className="text-xs text-slate-600">
              {book.authorOrPublisher ? `${book.authorOrPublisher} · ` : ''}
              <span className="font-mono text-slate-500">{book.fileName}</span>
            </p>

            {book.summary && (
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed pt-1 max-w-3xl">
                {book.summary}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void openBookReader(book)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${theme.solidButton}`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Buka &amp; Baca</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateToModul({ bookId: book.id })}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${theme.softButton}`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>
                {bookModuls.length > 0
                  ? `Modul Ajar (${bookModuls.length})`
                  : 'Buat Modul Ajar'}
              </span>
            </button>

            {bookLkpds.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigateToLkpd({ bookId: book.id })}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${theme.softButton}`}
              >
                <ClipboardList className="w-3.5 h-3.5" />
                <span>Buka LKPD ({bookLkpds.length})</span>
              </button>
            )}

            <button
              type="button"
              disabled={reattachingBookId === book.id}
              onClick={() => triggerReattach(book)}
              title="Simpan ulang salinan file di perangkat ini"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>
                {reattachingBookId === book.id ? 'Menyimpan...' : 'Lampirkan Ulang'}
              </span>
            </button>

            {isConfirmDelete ? (
              <div className="inline-flex items-center gap-1.5 bg-white border border-rose-200 rounded-lg px-2 py-1">
                <button
                  type="button"
                  disabled={deletingId === book.id}
                  onClick={() => void handleDeleteBook(book)}
                  className="px-2 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded disabled:opacity-50"
                >
                  {deletingId === book.id ? 'Menghapus...' : 'Hapus Buku & Bab'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteId(book.id)}
                aria-label={`Hapus buku ${book.title}`}
                className="p-2 text-slate-500 hover:text-rose-600 bg-white border border-slate-300 rounded-lg"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      <BookChaptersList
                book={book}
                theme={theme}
                bookChapters={bookChapters}
                bookLkpds={bookLkpds}
                bookModuls={bookModuls}
                isExpanded={isExpanded}
                onNavigateToLkpd={onNavigateToLkpd}
                onNavigateToMateri={onNavigateToMateri}
                onNavigateToModul={onNavigateToModul}
                onUseInJournal={onUseInJournal}
                setExpandedBookIds={setExpandedBookIds}
              />
    </article>
  );
}
