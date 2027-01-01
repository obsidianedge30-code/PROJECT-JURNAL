import { BookOpen, ClipboardList, Layers } from 'lucide-react';
import type { Textbook } from '../../types/pai';
import type { BookFeedback } from './textbookHelpers';

interface TextbookFeedbackBannerProps {
  feedback: BookFeedback | null;
  openBookReader: (book: Textbook) => void;
  onNavigateToLkpd: (options?: { bookId?: string; lkpdId?: string }) => void;
  onNavigateToMateri: () => void;
  onNavigateToModul: (options?: { bookId?: string; modulId?: string }) => void;
}

export function TextbookFeedbackBanner({
  feedback,
  openBookReader,
  onNavigateToLkpd,
  onNavigateToMateri,
  onNavigateToModul,
}: TextbookFeedbackBannerProps) {
  return (
    <>
    {feedback && (
      <div
        className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          feedback.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : 'bg-rose-50 border-rose-200 text-rose-900'
        }`}
      >
        <p className="text-sm">{feedback.message}</p>
        {feedback.type === 'success' && feedback.book && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void openBookReader(feedback.book!)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg transition-colors whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Buka File</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateToModul({ bookId: feedback.book!.id })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Buka Modul Ajar Buku Ini</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateToLkpd({ bookId: feedback.book!.id })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Buka LKPD Buku Ini</span>
            </button>
            <button
              type="button"
              onClick={onNavigateToMateri}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-emerald-200 text-emerald-800 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Buka Materi, KD &amp; IPK</span>
            </button>
          </div>
        )}
      </div>
    )}
    </>
  );
}
