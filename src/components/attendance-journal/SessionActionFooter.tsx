import { FileText, Save } from 'lucide-react';

interface SessionActionFooterProps {
  handleSaveUnified: (alsoSaveJournal: boolean) => void;
  saving: boolean;
}

export function SessionActionFooter({
  handleSaveUnified,
  saving,
}: SessionActionFooterProps) {
  return (
    <div className="p-4 border-t border-slate-200 bg-white flex flex-wrap items-center justify-end gap-3">
      <button
        type="button"
        disabled={saving}
        onClick={() => void handleSaveUnified(false)}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-50"
      >
        <Save className="w-3.5 h-3.5" />
        <span>Simpan Absensi Saja</span>
      </button>
      <button
        type="button"
        disabled={saving}
        onClick={() => void handleSaveUnified(true)}
        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors disabled:opacity-50"
      >
        <FileText className="w-4 h-4" />
        <span>
          {saving ? 'Menyimpan...' : 'Simpan Absensi & Jurnal Sekaligus'}
        </span>
      </button>
    </div>
  );
}
