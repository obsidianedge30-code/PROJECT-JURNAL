import type { SubjectTheme } from '../lib/subjectTheme';
import type { CurriculumItem, Textbook } from '../types/pai';
import { PdfPageControls } from './pdf-reader/PdfPageControls';
import { ReaderTocPanel } from './pdf-reader/ReaderTocPanel';
import { ReaderTopBar } from './pdf-reader/ReaderTopBar';
import { ReaderViewport } from './pdf-reader/ReaderViewport';
import { usePdfReader } from './pdf-reader/usePdfReader';

interface PdfBookReaderModalProps {
  book: Textbook;
  chapters: CurriculumItem[];
  theme: SubjectTheme;
  pdfBlob: Blob | null;
  blobUrl: string | null;
  loading: boolean;
  missingFile: boolean;
  error: string | null;
  onClose: () => void;
  onRequestReattach: () => void;
  onUseInJournal: (chapter: CurriculumItem) => void;
}



export function PdfBookReaderModal({
  book,
  chapters,
  theme,
  pdfBlob,
  blobUrl,
  loading,
  missingFile,
  error,
  onClose,
  onRequestReattach,
  onUseInJournal,
}: PdfBookReaderModalProps) {
  const {
    canvasRef,
    combinedError,
    currentPage,
    extractedTextContent,
    goToPage,
    loadingTextDoc,
    numPages,
    pageInput,
    pdfDoc,
    readerKind,
    renderingPage,
    setPageInput,
    setShowToc,
    setZoom,
    showToc,
    viewportWrapRef,
    zoom,
  } = usePdfReader({ book, error, onClose, pdfBlob });


  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pembaca Buku Ajar: ${book.title}`}
      className="fixed inset-0 z-50 bg-slate-900/80 flex flex-col"
    >
      {/* Top Bar */}
      <ReaderTopBar
        blobUrl={blobUrl}
        book={book}
        onClose={onClose}
        onRequestReattach={onRequestReattach}
        setShowToc={setShowToc}
        showToc={showToc}
        theme={theme}
      />

      {/* Main Split Body */}
      <div className="flex-1 min-h-0 flex relative">
        {/* Collapsible TOC Sidebar */}
        {showToc && (
          <ReaderTocPanel
          book={book}
          chapters={chapters}
          goToPage={goToPage}
          numPages={numPages}
          onClose={onClose}
          onUseInJournal={onUseInJournal}
          readerKind={readerKind}
          setShowToc={setShowToc}
            theme={theme}
          />
        )}

        {/* Document Viewport */}
        <div className="flex-1 min-w-0 flex flex-col bg-slate-800">
          {/* Controls bar for PDF & Image zoom */}
          {!combinedError && !missingFile && ((readerKind === 'pdf' && pdfDoc && numPages > 0) || (readerKind === 'image' && blobUrl)) && (
            <PdfPageControls
              book={book}
              currentPage={currentPage}
              goToPage={goToPage}
              numPages={numPages}
              pageInput={pageInput}
            pdfDoc={pdfDoc}
              readerKind={readerKind}
              setPageInput={setPageInput}
              setZoom={setZoom}
              zoom={zoom}
            />
          )}

          {/* Scroll Container */}
          <ReaderViewport
            blobUrl={blobUrl}
            book={book}
            canvasRef={canvasRef}
            combinedError={combinedError}
            extractedTextContent={extractedTextContent}
            loading={loading}
            loadingTextDoc={loadingTextDoc}
            missingFile={missingFile}
            onRequestReattach={onRequestReattach}
            pdfDoc={pdfDoc}
            readerKind={readerKind}
            renderingPage={renderingPage}
            theme={theme}
            viewportWrapRef={viewportWrapRef}
            zoom={zoom}
          />
        </div>
      </div>
    </div>
  );
}
