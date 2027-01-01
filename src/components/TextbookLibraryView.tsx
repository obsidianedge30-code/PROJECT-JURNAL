import { useState } from 'react';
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


import { useTextbookLibraryDerived } from './textbook-library/useTextbookLibraryDerived';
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

const derived = useTextbookLibraryDerived({ textbooks, curriculumItems, lkpds, modulAjars });
const {
  chaptersByBookId,
  filteredBooks,
  lkpdsByBookId,
  modulsByBookId,
  filterGrade,
  filterSubject,
  searchQuery,
  setFilterGrade,
  setFilterSubject,
  setSearchQuery,
} = derived;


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
