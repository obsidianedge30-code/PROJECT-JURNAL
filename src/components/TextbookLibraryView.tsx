import { useMemo, useState } from 'react';
import { getSubjectTheme } from '../lib/subjectTheme';
import { type CurriculumItem, type LkpdWorksheet, type ModulAjar, type TeacherProfile, type Textbook } from '../types/pai';
import { PdfBookReaderModal } from './PdfBookReaderModal';
import { BookFilterBar } from './textbook-library/BookFilterBar';
import { BookshelfList } from './textbook-library/BookshelfList';
import { BookUploadInputs } from './textbook-library/BookUploadInputs';
import { TextbookFeedbackBanner } from './textbook-library/TextbookFeedbackBanner';
import { TextbookHeader } from './textbook-library/TextbookHeader';
import { TextbookUploadCard } from './textbook-library/TextbookUploadCard';
import type { BookFeedback } from './textbook-library/textbookHelpers';
import { useBookReader } from './textbook-library/useBookReader';
import { useBookUpload } from './textbook-library/useBookUpload';

interface TextbookLibraryViewProps {
  uid: string;
  profile: TeacherProfile | null;
  subjects: string[];
  textbooks: Textbook[];
  curriculumItems: CurriculumItem[];
  lkpds: LkpdWorksheet[];
  modulAjars: ModulAjar[];
  onRefreshAll: () => Promise<void>;
  onNavigateToMateri: () => void;
  onNavigateToLkpd: (options?: { bookId?: string; lkpdId?: string }) => void;
  onNavigateToModul: (options?: { bookId?: string; modulId?: string }) => void;
  onUseInJournal: (item: CurriculumItem) => void;
}


export function TextbookLibraryView({
  uid,
  subjects,
  textbooks,
  curriculumItems,
  lkpds,
  modulAjars,
  onRefreshAll,
  onNavigateToMateri,
  onNavigateToLkpd,
  onNavigateToModul,
  onUseInJournal,
}: TextbookLibraryViewProps) {

  const [filterSubject, setFilterSubject] = useState<string>('all');
  const [filterGrade, setFilterGrade] = useState<'all' | '7' | '8' | '9'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [expandedBookIds, setExpandedBookIds] = useState<Record<string, boolean>>({});

  const [feedback, setFeedback] = useState<BookFeedback | null>(null);





  const {
    handleUploadBookFile,
    isDragActive,
    setIsDragActive,
    setUploadGrade,
    setUploadSubject,
    uploadGrade,
    uploadInputRef,
    uploadStage,
    uploadSubject,
    uploading,
  } = useBookUpload({
    onRefreshAll,
    setExpandedBookIds,
    setFeedback,
    subjects,
    uid,
  });

  const {
    closeReader,
    confirmDeleteId,
    deletingId,
    handleDeleteBook,
    handleReattachFileSelected,
    openBookReader,
    readerBlob,
    readerBook,
    readerError,
    readerLoading,
    readerMissingFile,
    readerUrl,
    reattachInputRef,
    reattachingBookId,
    setConfirmDeleteId,
    triggerReattach,
  } = useBookReader({ onRefreshAll, setFeedback, uid });

  const chaptersByBookId = useMemo(() => {
    const map = new Map<string, CurriculumItem[]>();
    curriculumItems.forEach((item) => {
      if (!item.bookId) return;
      const list = map.get(item.bookId) || [];
      list.push(item);
      map.set(item.bookId, list);
    });
    return map;
  }, [curriculumItems]);

  const lkpdsByBookId = useMemo(() => {
    const map = new Map<string, LkpdWorksheet[]>();
    lkpds.forEach((lkpd) => {
      if (!lkpd.bookId) return;
      const list = map.get(lkpd.bookId) || [];
      list.push(lkpd);
      map.set(lkpd.bookId, list);
    });
    return map;
  }, [lkpds]);

  const modulsByBookId = useMemo(() => {
    const map = new Map<string, ModulAjar[]>();
    modulAjars.forEach((mod) => {
      if (!mod.bookId) return;
      const list = map.get(mod.bookId) || [];
      list.push(mod);
      map.set(mod.bookId, list);
    });
    return map;
  }, [modulAjars]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return textbooks.filter((book) => {
      if (filterSubject !== 'all' && book.subject !== filterSubject) return false;
      if (filterGrade !== 'all' && book.gradeLevel !== filterGrade) return false;
      if (q) {
        const chaptersText = (chaptersByBookId.get(book.id) || [])
          .map((c) => `${c.kdCode || ''} ${c.topicTitle}`)
          .join(' ');
        const hay = `${book.title} ${book.authorOrPublisher || ''} ${book.summary || ''} ${book.fileName} ${chaptersText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [textbooks, filterSubject, filterGrade, searchQuery, chaptersByBookId]);





  const uploadTheme = getSubjectTheme(uploadSubject, subjects);
  const readerChapters = readerBook ? chaptersByBookId.get(readerBook.id) || [] : [];
  const readerTheme = readerBook ? getSubjectTheme(readerBook.subject, subjects) : uploadTheme;

  return (
    <div className="space-y-6">
      {/* Header */}
      <TextbookHeader
        onNavigateToLkpd={onNavigateToLkpd}
        onNavigateToMateri={onNavigateToMateri}
        onNavigateToModul={onNavigateToModul}
      />

      {/* Hidden inputs */}
      <BookUploadInputs
        handleReattachFileSelected={handleReattachFileSelected}
        handleUploadBookFile={handleUploadBookFile}
        reattachInputRef={reattachInputRef}
        uploadInputRef={uploadInputRef}
      />

      {/* Upload & Auto-Read Card */}
      <TextbookUploadCard
        handleUploadBookFile={handleUploadBookFile}
        isDragActive={isDragActive}
        setIsDragActive={setIsDragActive}
        setUploadGrade={setUploadGrade}
        setUploadSubject={setUploadSubject}
        subjects={subjects}
        uploadGrade={uploadGrade}
        uploadInputRef={uploadInputRef}
        uploadStage={uploadStage}
        uploadSubject={uploadSubject}
        uploadTheme={uploadTheme}
        uploading={uploading}
      />

      {/* Feedback Banner */}
      <TextbookFeedbackBanner
        feedback={feedback}
        openBookReader={openBookReader}
        onNavigateToLkpd={onNavigateToLkpd}
        onNavigateToMateri={onNavigateToMateri}
        onNavigateToModul={onNavigateToModul}
      />

      {/* Filter Bar */}
      <BookFilterBar
        filterGrade={filterGrade}
        filterSubject={filterSubject}
        filteredBooks={filteredBooks}
        searchQuery={searchQuery}
        setFilterGrade={setFilterGrade}
        setFilterSubject={setFilterSubject}
        setSearchQuery={setSearchQuery}
        subjects={subjects}
      />

      {/* Bookshelf List */}
      <BookshelfList
        chaptersByBookId={chaptersByBookId}
        confirmDeleteId={confirmDeleteId}
        deletingId={deletingId}
        expandedBookIds={expandedBookIds}
        filteredBooks={filteredBooks}
        handleDeleteBook={handleDeleteBook}
        lkpdsByBookId={lkpdsByBookId}
        modulsByBookId={modulsByBookId}
        onNavigateToLkpd={onNavigateToLkpd}
        onNavigateToMateri={onNavigateToMateri}
    onNavigateToModul={onNavigateToModul}
        onUseInJournal={onUseInJournal}
        openBookReader={openBookReader}
        reattachingBookId={reattachingBookId}
        setConfirmDeleteId={setConfirmDeleteId}
        setExpandedBookIds={setExpandedBookIds}
        subjects={subjects}
        textbooks={textbooks}
        triggerReattach={triggerReattach}
      />

      {/* Embedded Multi-Format Reader Modal */}
      {readerBook && (
        <PdfBookReaderModal
          book={readerBook}
          chapters={readerChapters}
          theme={readerTheme}
          pdfBlob={readerBlob}
          blobUrl={readerUrl}
          loading={readerLoading}
          missingFile={readerMissingFile}
          error={readerError}
          onClose={closeReader}
          onRequestReattach={() => triggerReattach(readerBook)}
          onUseInJournal={onUseInJournal}
        />
      )}
    </div>
  );
}
