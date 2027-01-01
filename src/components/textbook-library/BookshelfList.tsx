import { getSubjectTheme } from '../../lib/subjectTheme';
import type { Dispatch, SetStateAction } from 'react';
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

import { BookCard } from './BookCard';
import { BookshelfEmptyState } from './BookshelfEmptyState';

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
      <BookshelfEmptyState textbooks={textbooks} />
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
            <BookCard
              book={book}
              theme={theme}
              bookChapters={bookChapters}
              bookLkpds={bookLkpds}
              bookModuls={bookModuls}
              isExpanded={isExpanded}
              isConfirmDelete={isConfirmDelete}
              deletingId={deletingId}
              reattachingBookId={reattachingBookId}
              handleDeleteBook={handleDeleteBook}
              onNavigateToLkpd={onNavigateToLkpd}
              onNavigateToMateri={onNavigateToMateri}
              onNavigateToModul={onNavigateToModul}
              onUseInJournal={onUseInJournal}
              openBookReader={openBookReader}
              setExpandedBookIds={setExpandedBookIds}
              setConfirmDeleteId={setConfirmDeleteId}
              triggerReattach={triggerReattach}
            />
          );
        })}
      </div>
    )}
    </>
  );
}
