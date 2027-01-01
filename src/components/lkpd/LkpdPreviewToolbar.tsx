import type { Dispatch, SetStateAction } from 'react';
import { Pencil, Printer, RefreshCw, Trash2 } from 'lucide-react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import type { LkpdWorksheet } from '../../types/pai';

interface LkpdPreviewToolbarProps {
  activeLkpd: LkpdWorksheet;
  activeTheme: SubjectTheme;
  confirmDeleteId: string | null;
  deletingId: string | null;
  handleDelete: (id: string) => void;
  handleRegenerateActive: (item: LkpdWorksheet) => void;
  includeRubricInPrint: boolean;
  openEditModal: (item: LkpdWorksheet) => void;
  regenerating: boolean;
  setConfirmDeleteId: Dispatch<SetStateAction<string | null>>;
  setIncludeRubricInPrint: Dispatch<SetStateAction<boolean>>;
}

export function LkpdPreviewToolbar({
  activeLkpd,
  activeTheme,
  confirmDeleteId,
  deletingId,
  handleDelete,
  handleRegenerateActive,
  includeRubricInPrint,
  openEditModal,
  regenerating,
  setConfirmDeleteId,
  setIncludeRubricInPrint,
}: LkpdPreviewToolbarProps) {
  return (
  <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 no-print">
    <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
      <input
        type="checkbox"
        checked={includeRubricInPrint}
        onChange={(e) => setIncludeRubricInPrint(e.target.checked)}
        className="rounded border-slate-300 text-emerald-700"
      />
      <span>Sertakan Rubrik Penilaian saat cetak</span>
    </label>

    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={regenerating}
        onClick={() => void handleRegenerateActive(activeLkpd)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors disabled:opacity-50"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${regenerating ? 'animate-spin' : ''}`} />
        <span>{regenerating ? 'Menyusun...' : 'Susun Ulang AI'}</span>
      </button>

      <button
        type="button"
        onClick={() => openEditModal(activeLkpd)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
      >
        <Pencil className="w-3.5 h-3.5" />
        <span>Edit</span>
      </button>

      <button
        type="button"
        onClick={() => window.print()}
        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${activeTheme.solidButton}`}
      >
        <Printer className="w-3.5 h-3.5" />
        <span>Cetak / PDF</span>
      </button>

      {confirmDeleteId === activeLkpd.id ? (
        <div className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">
          <button
            type="button"
            disabled={deletingId === activeLkpd.id}
            onClick={() => void handleDelete(activeLkpd.id)}
            className="px-2 py-0.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded disabled:opacity-50"
          >
            {deletingId === activeLkpd.id ? 'Menghapus...' : 'Ya, Hapus'}
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteId(null)}
            className="px-1.5 py-0.5 text-xs text-slate-600 hover:text-slate-900"
          >
            Batal
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirmDeleteId(activeLkpd.id)}
          aria-label="Hapus LKPD"
          className="p-1.5 text-slate-500 hover:text-rose-600 bg-white border border-slate-300 rounded-lg"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  </div>
  );
}
