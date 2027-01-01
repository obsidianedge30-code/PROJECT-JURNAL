import { FileDown, Plus, Sparkles } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import { downloadBulkModulsAsWord } from '../../lib/modulExport';
import type { ModulAjar, TeacherProfile, Textbook } from '../../types/pai';

interface ModulAjarHeaderProps {
  filterBookId: string;
  filterSubject: string;
  filteredModuls: ModulAjar[];
  openManualCreate: () => void;
  profile: TeacherProfile | null;
  setShowPickerModal: Dispatch<SetStateAction<boolean>>;
  textbookById: Map<string, Textbook>;
}

export function ModulAjarHeader({
  filterBookId,
  filterSubject,
  filteredModuls,
  openManualCreate,
  profile,
  setShowPickerModal,
  textbookById,
}: ModulAjarHeaderProps) {
  return (
    <div className="print:hidden flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Ruang Modul Ajar (Kurikulum Merdeka Fase D)
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Modul ajar lengkap otomatis tersusun dari setiap bab buku ajar yang diunggah, siap edit, cetak PDF, atau unduh ke Microsoft Word (.doc).
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
        {filteredModuls.length > 1 && (
          <button
            type="button"
            onClick={() =>
              downloadBulkModulsAsWord(
                filteredModuls,
                filterBookId !== 'all'
                  ? textbookById.get(filterBookId)?.title || 'Buku_Ajar'
                  : filterSubject !== 'all'
                    ? filterSubject
                    : 'Semua_Bab',
                profile,
                textbookById
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-800 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Unduh Semua ({filteredModuls.length} Bab) Word</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setShowPickerModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Buat dari Materi / Buku</span>
        </button>
        <button
          type="button"
          onClick={openManualCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Tulis Manual</span>
        </button>
      </div>
    </div>
  );
}
