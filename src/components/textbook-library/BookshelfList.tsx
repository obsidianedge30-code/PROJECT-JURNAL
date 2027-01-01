import { BookOpen, ChevronDown, ChevronUp, ClipboardList, FileText, FolderOpen, Layers, Library, Trash2 } from 'lucide-react';
import { getSubjectTheme } from '../../lib/subjectTheme';
import { formatFileSize } from './textbookHelpers';
import type { Dispatch, SetStateAction } from 'react';
import { subjectUsesPaiElements } from '../../types/pai';
import type { CurriculumItem, LkpdWorksheet, ModulAjar, Textbook } from '../../types/pai';

interface BookshelfListProps {
  chaptersByBookId: Map<string, CurriculumItem[]>;
  confirmDeleteId: string | null;
  deletingId: string | null;
  expandedBookIds: Record<string, boolean>;
  filteredBooks: Textbook[];
  handleDeleteBook: (book: Textbook) => void;
  lkpdsByBookId: Map<string, LkpdWorksheet[]>;
  modulsByBookId: Map<string, ModulAjar[]>;
  onNavigateToLkpd: (options?: { bookId?: string; lkpdId?: string }) => void;
  onNavigateToMateri: () => void;
  onNavigateToModul: (options?: { bookId?: string; modulId?: string }) => void;
  onUseInJournal: (item: CurriculumItem) => void;
  openBookReader: (book: Textbook) => void;
  reattachingBookId: string | null;
  setConfirmDeleteId: Dispatch<SetStateAction<string | null>>;
  setExpandedBookIds: Dispatch<SetStateAction<Record<string, boolean>>>;
  subjects: string[];
  textbooks: Textbook[];
  triggerReattach: (book: Textbook) => void;
}

export function BookshelfList({
  chaptersByBookId,
  confirmDeleteId,
  deletingId,
  expandedBookIds,
  filteredBooks,
  handleDeleteBook,
  lkpdsByBookId,
  modulsByBookId,
  onNavigateToLkpd,
  onNavigateToMateri,
  onNavigateToModul,
  onUseInJournal,
  openBookReader,
  reattachingBookId,
  setConfirmDeleteId,
  setExpandedBookIds,
  subjects,
  textbooks,
  triggerReattach,
}: BookshelfListProps) {
  return (
    <>
    {filteredBooks.length === 0 ? (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
        <Library className="w-8 h-8 text-slate-300 mx-auto" />
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-800">
            {textbooks.length === 0
              ? 'Belum ada Buku atau Bahan Ajar yang diunggah'
              : 'Tidak ada bahan ajar yang cocok dengan filter'}
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {textbooks.length === 0
              ? 'Unggah file PDF, Word, PowerPoint, Excel, atau foto halaman buku paket PAI & Pendidikan Al-Qur’an di atas agar semua bab otomatis masuk ke daftar materi dan bisa langsung dibaca dari aplikasi.'
              : 'Coba pilih filter mapel atau kelas lain untuk melihat buku yang sudah tersimpan.'}
          </p>
        </div>
      </div>
    ) : (
      <div className="space-y-4">
        {filteredBooks.map((book) => {
          const theme = getSubjectTheme(book.subject, subjects);
          const bookChapters = chaptersByBookId.get(book.id) || [];
          const bookLkpds = lkpdsByBookId.get(book.id) || [];
          const bookModuls = modulsByBookId.get(book.id) || [];
          const isExpanded = !!expandedBookIds[book.id];
          const isConfirmDelete = confirmDeleteId === book.id;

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
            </article>
          );
        })}
      </div>
    )}
    </>
  );
}
