import type { Dispatch, RefObject, SetStateAction } from 'react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import type { CurriculumItem, Textbook } from '../../types/pai';
import type * as pdfjsLib from 'pdfjs-dist';

export type ReaderKind = 'pdf' | 'image' | 'text';

export function detectReaderKind(fileName: string, blob?: Blob | null): ReaderKind {
  const lower = (fileName || '').toLowerCase();
  const mime = (blob?.type || '').toLowerCase();
  if (lower.endsWith('.pdf') || mime === 'application/pdf') {
    return 'pdf';
  }
  if (
    /\.(png|jpe?g|webp|gif|bmp)$/i.test(lower) ||
    mime.startsWith('image/')
  ) {
    return 'image';
  }
  return 'text';
}

export interface PdfPageControlsProps {
  book: Textbook;
  currentPage: number;
  goToPage: (target: number) => void;
  numPages: number;
  pageInput: string;
  pdfDoc: pdfjsLib.PDFDocumentProxy | null;
  readerKind: ReaderKind;
  setPageInput: Dispatch<SetStateAction<string>>;
  setZoom: Dispatch<SetStateAction<number>>;
  zoom: number;
}

export interface ReaderViewportProps {
  blobUrl: string | null;
  book: Textbook;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  combinedError: string | null;
  extractedTextContent: string;
  loading: boolean;
  loadingTextDoc: boolean;
  missingFile: boolean;
  onRequestReattach: () => void;
  pdfDoc: pdfjsLib.PDFDocumentProxy | null;
  readerKind: ReaderKind;
  renderingPage: boolean;
  theme: SubjectTheme;
  viewportWrapRef: RefObject<HTMLDivElement | null>;
  zoom: number;
}

export interface ReaderTocProps {
  book: Textbook;
  chapters: CurriculumItem[];
  goToPage: (target: number) => void;
  numPages: number;
  onClose: () => void;
  onUseInJournal: (chapter: CurriculumItem) => void;
  readerKind: ReaderKind;
  setShowToc: Dispatch<SetStateAction<boolean>>;
  theme: SubjectTheme;
}

export interface ReaderTopBarProps {
  blobUrl: string | null;
  book: Textbook;
  onClose: () => void;
  onRequestReattach: () => void;
  setShowToc: Dispatch<SetStateAction<boolean>>;
  showToc: boolean;
  theme: SubjectTheme;
}

export interface UsePdfReaderParams {
  book: Textbook;
  error: string | null;
  onClose: () => void;
  pdfBlob: Blob | null;
}
