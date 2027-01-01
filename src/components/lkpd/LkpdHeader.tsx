import { Plus, Sparkles } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';

interface LkpdHeaderProps {
  openManualCreate: () => void;
  setPickerSearch: Dispatch<SetStateAction<string>>;
  setShowPickerModal: Dispatch<SetStateAction<boolean>>;
}

export function LkpdHeader({
  openManualCreate,
  setPickerSearch,
  setShowPickerModal,
}: LkpdHeaderProps) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          LKPD Siswa (Lembar Kerja Peserta Didik)
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          LKPD otomatis disusun setiap kali Anda mengunggah buku ajar atau dipilih langsung dari Materi, KD &amp; IPK. Siap diedit dan dicetak untuk siswa.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => {
            setPickerSearch('');
            setShowPickerModal(true);
          }}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
        >
          <Sparkles className="w-4 h-4" />
          <span>Buat LKPD dari Materi/KD</span>
        </button>

        <button
          type="button"
          onClick={openManualCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Tambah Manual</span>
        </button>
      </div>
    </div>
  );
}
