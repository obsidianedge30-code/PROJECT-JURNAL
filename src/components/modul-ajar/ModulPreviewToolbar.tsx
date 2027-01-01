import type { Dispatch, SetStateAction } from 'react';
import { Download, Loader2, Pencil, Printer, RefreshCw, Trash2 } from 'lucide-react';
import { downloadSingleModulAsWord } from '../../lib/modulExport';
import type { ModulAjar, TeacherProfile, Textbook } from '../../types/pai';

interface ModulPreviewToolbarProps {
  activeBook: Textbook | undefined;
  activeModul: ModulAjar;
  confirmDeleteId: string | null;
  deletingId: string | null;
  handleDelete: (modulId: string) => void;
  handleRegenerateActive: () => void;
  openEditModal: (m: ModulAjar) => void;
  profile: TeacherProfile | null;
  regenerating: boolean;
  setConfirmDeleteId: Dispatch<SetStateAction<string | null>>;
}

export function ModulPreviewToolbar({
  activeBook,
  activeModul,
  confirmDeleteId,
  deletingId,
  handleDelete,
  handleRegenerateActive,
  openEditModal,
  profile,
  regenerating,
  setConfirmDeleteId,
}: ModulPreviewToolbarProps) {
  return (
  <div className="print:hidden bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2.5">
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => downloadSingleModulAsWord(activeModul, profile, activeBook)}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Unduh Word (.doc)</span>
      </button>
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
      >
        <Printer className="w-3.5 h-3.5" />
        <span>Cetak / PDF</span>
      </button>
      <button
        type="button"
        onClick={() => openEditModal(activeModul)}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
      >
        <Pencil className="w-3.5 h-3.5" />
        <span>Edit</span>
      </button>
      <button
        type="button"
        disabled={regenerating}
        onClick={() => void handleRegenerateActive()}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-indigo-800 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg transition-colors disabled:opacity-50"
      >
        {regenerating ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <RefreshCw className="w-3.5 h-3.5" />
        )}
        <span>{regenerating ? 'Menyusun Ulang...' : 'Susun Ulang AI'}</span>
      </button>
    </div>

    {confirmDeleteId === activeModul.id ? (
      <div className="inline-flex items-center gap-1.5">
        <button
          type="button"
          disabled={deletingId === activeModul.id}
          onClick={() => void handleDelete(activeModul.id)}
          className="px-2.5 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg disabled:opacity-50"
        >
          {deletingId === activeModul.id ? 'Menghapus...' : 'Hapus Permanen'}
        </button>
        <button
          type="button"
          onClick={() => setConfirmDeleteId(null)}
          className="px-2 py-1.5 text-xs text-slate-600 hover:text-slate-900"
        >
          Batal
        </button>
      </div>
    ) : (
      <button
        type="button"
        onClick={() => setConfirmDeleteId(activeModul.id)}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-500 hover:text-rose-600 border border-slate-200 rounded-lg"
      >
        <Trash2 className="w-3.5 h-3.5" />
        <span>Hapus</span>
      </button>
    )}
  </div>
  );
}
