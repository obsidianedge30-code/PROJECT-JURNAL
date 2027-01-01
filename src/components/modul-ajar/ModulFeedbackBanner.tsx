import { X } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { ModulFeedback } from './useModulGeneration';

interface ModulFeedbackBannerProps {
  feedback: NonNullable<ModulFeedback>;
  setFeedback: Dispatch<SetStateAction<ModulFeedback>>;
}

export function ModulFeedbackBanner({
  feedback,
  setFeedback,
}: ModulFeedbackBannerProps) {
  return (
    <div
      className={`print:hidden p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
        feedback.type === 'success'
          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
          : 'bg-rose-50 border-rose-200 text-rose-900'
      }`}
    >
      <span>{feedback.message}</span>
      <button
        type="button"
        onClick={() => setFeedback(null)}
        className="text-slate-500 hover:text-slate-800 shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
