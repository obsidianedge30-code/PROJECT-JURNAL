import type { Dispatch, SetStateAction } from 'react';
import { Check } from 'lucide-react';
import type { ParsedPreviewState } from './kaldikHelpers';

interface KaldikPreviewHeaderProps {
  handleSaveParsedPreview: () => void;
  preview: ParsedPreviewState;
  savingBulk: boolean;
  setPreview: Dispatch<SetStateAction<ParsedPreviewState | null>>;
}

export function KaldikPreviewHeader({
  handleSaveParsedPreview,
  preview,
  savingBulk,
  setPreview,
}: KaldikPreviewHeaderProps) {
  return (
  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-slate-100 pb-4">
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-indigo-800">
        <span>HASIL PEMBACAAN KALDIK</span>
        <span className="text-slate-300">·</span>
        <span className="tabular-nums">{preview.events.length} agenda ditemukan</span>
      </div>
      <h3 className="text-base font-bold text-slate-900">{preview.sourceTitle}</h3>
      {preview.summary && (
        <p className="text-xs text-slate-600 leading-relaxed">{preview.summary}</p>
      )}
    </div>

    <div className="flex flex-wrap items-center gap-3 shrink-0">
      <div>
        <label className="block text-[11px] font-medium text-slate-600 mb-1">
          Tahun Ajaran Target
        </label>
        <input
          type="text"
          maxLength={20}
          value={preview.academicYear}
          onChange={(e) =>
            setPreview((prev) =>
              prev ? { ...prev, academicYear: e.target.value } : null
            )
          }
          className="w-28 px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
        />
      </div>
      <button
        type="button"
        onClick={() => setPreview(null)}
        className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
      >
        Batal
      </button>
      <button
        type="button"
        disabled={savingBulk || preview.events.length === 0}
        onClick={handleSaveParsedPreview}
        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
      >
        <Check className="w-4 h-4" />
        <span>{savingBulk ? 'Menyimpan...' : 'Terapkan ke Kalender Pendidikan'}</span>
      </button>
    </div>
  </div>
  );
}
