import { ChevronDown, ChevronUp, ClipboardList, FileText, Layers } from 'lucide-react';
import { subjectUsesPaiElements } from '../../types/pai';
import type { Dispatch, SetStateAction } from 'react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import type { CurriculumItem, LkpdWorksheet, ModulAjar, Textbook } from '../../types/pai';

interface BookChaptersListProps {
  book: Textbook;
  theme: SubjectTheme;
  bookChapters: CurriculumItem[];
  bookLkpds: LkpdWorksheet[];
  bookModuls: ModulAjar[];
  isExpanded: boolean;
  onNavigateToLkpd: (options?: { bookId?: string; lkpdId?: string }) => void;
  onNavigateToMateri: () => void;
  onNavigateToModul: (options?: { bookId?: string; modulId?: string }) => void;
  onUseInJournal: (item: CurriculumItem) => void;
  setExpandedBookIds: Dispatch<SetStateAction<Record<string, boolean>>>;
}

export function BookChaptersList({
  book,
  theme,
  bookChapters,
  bookLkpds,
  bookModuls,
  isExpanded,
  onNavigateToLkpd,
  onNavigateToMateri,
  onNavigateToModul,
  onUseInJournal,
  setExpandedBookIds,
}: BookChaptersListProps) {
  return (
    <>
      {/* Expandable Chapters List */}
      <div className="px-5 py-3 bg-white flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() =>
            setExpandedBookIds((prev) => ({ ...prev, [book.id]: !isExpanded }))
          }
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-slate-900"
        >
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-slate-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500" />
          )}
          <span>
            Daftar Isi &amp; Bab Tersimpan ({bookChapters.length} bab masuk ke Materi, KD &amp; IPK)
          </span>
        </button>

        <button
          type="button"
          onClick={onNavigateToMateri}
          className={`text-xs font-medium hover:underline ${theme.subTextAccent}`}
        >
          Kelola semua di Materi, KD &amp; IPK
        </button>
      </div>

      {isExpanded && (
        <div className="border-t border-slate-200 divide-y divide-slate-100">
          {bookChapters.length === 0 ? (
            <div className="p-4 text-xs text-slate-500">
              Bab dari buku ini belum ditemukan di daftar materi atau sudah dihapus terpisah.
            </div>
          ) : (
            bookChapters.map((chapter, idx) => {
              const matchedLkpd =
                bookLkpds.find((l) => l.curriculumItemId === chapter.id) ||
                bookLkpds.find((l) => l.topicTitle === chapter.topicTitle);
              const matchedModul =
                bookModuls.find((m) => m.curriculumItemId === chapter.id) ||
                bookModuls.find((m) => m.topicTitle === chapter.topicTitle);
              return (
                <div
                  key={chapter.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono text-slate-400 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      {chapter.kdCode && (
                        <span className="font-mono font-semibold text-slate-700">
                          {chapter.kdCode}
                        </span>
                      )}
                      <span>·</span>
                      <span>Semester {chapter.semester}</span>
                      {subjectUsesPaiElements(chapter.subject) &&
                        chapter.elementPai !== 'Umum' && (
                          <>
                            <span>·</span>
                            <span>{chapter.elementPai}</span>
                          </>
                        )}
                      {chapter.pageRange && (
                        <>
                          <span>·</span>
                          <span className="font-mono text-slate-700">
                            {chapter.pageRange}
                          </span>
                        </>
                      )}
                      <span>·</span>
                      <span className="font-mono tabular-nums">{chapter.allocationJp} JP</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      {chapter.topicTitle}
                    </p>
                    <p className="text-xs text-slate-600 line-clamp-2">
                      {chapter.competencyBasic}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
                    {matchedModul && (
                      <button
                        type="button"
                        onClick={() =>
                          onNavigateToModul({ bookId: book.id, modulId: matchedModul.id })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-800 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Modul Ajar</span>
                      </button>
                    )}
                    {matchedLkpd && (
                      <button
                        type="button"
                        onClick={() =>
                          onNavigateToLkpd({ bookId: book.id, lkpdId: matchedLkpd.id })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <ClipboardList className="w-3.5 h-3.5" />
                        <span>Buka LKPD</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onUseInJournal(chapter)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${theme.softButton}`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Absensi &amp; Jurnal</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </>
  );
}
