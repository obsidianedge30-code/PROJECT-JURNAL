import { Loader2, Sparkles } from 'lucide-react';
import type { BooksMissingEntry } from './useModulLibrary';
import type { CurriculumItem, Textbook } from '../../types/pai';

interface MissingModulsBannerProps {
  booksMissingModuls: BooksMissingEntry[];
  generatingBookId: string | null;
  handleGenerateAllForBook: (book: Textbook, chaptersToBuild: CurriculumItem[]) => Promise<void>;
}

export function MissingModulsBanner({
  booksMissingModuls,
  generatingBookId,
  handleGenerateAllForBook,
}: MissingModulsBannerProps) {
  return (
    <div className="print:hidden bg-indigo-50/70 border border-indigo-200 rounded-xl p-4 space-y-2.5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-indigo-950">
            Buku Ajar Siap Dibuatkan Modul Ajar Lengkap Secara Otomatis
          </p>
          <p className="text-xs text-indigo-800 mt-0.5">
            Ditemukan buku ajar yang babnya belum memiliki Modul Ajar. Klik untuk langsung menyusun semua bab dalam 1 klik:
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {booksMissingModuls.map(({ book, missingChapters }) => (
          <button
            key={book.id}
            type="button"
            disabled={!!generatingBookId}
            onClick={() => void handleGenerateAllForBook(book, missingChapters)}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-indigo-900 bg-white border border-indigo-300 hover:bg-indigo-100 rounded-lg transition-colors disabled:opacity-50"
          >
            {generatingBookId === book.id ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-indigo-700" />
            )}
            <span>
              {generatingBookId === book.id
                ? `Menyusun ${missingChapters.length} bab...`
                : `Buat ${missingChapters.length} Modul: ${book.title}`}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
