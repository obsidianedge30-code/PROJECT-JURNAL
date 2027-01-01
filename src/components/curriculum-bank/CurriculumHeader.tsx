import { Database, Download, Plus, Printer } from 'lucide-react';
import type { CurriculumItem } from '../../types/pai';

interface CurriculumHeaderProps {
  curriculumItems: CurriculumItem[];
  filteredItems: CurriculumItem[];
  handleExportCsv: () => void;
  handleSeedExamples: () => void;
  openNewForm: () => void;
  seeding: boolean;
}

export function CurriculumHeader({
  curriculumItems,
  filteredItems,
  handleExportCsv,
  handleSeedExamples,
  openNewForm,
  seeding,
}: CurriculumHeaderProps) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Bank Materi, Kompetensi Dasar (KD) &amp; IPK
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Ruang terstruktur untuk menyimpan Materi Pokok, KD, dan Indikator Pencapaian Kompetensi per mapel dan jenjang kelas.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {curriculumItems.length === 0 && (
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedExamples}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            <Database className="w-3.5 h-3.5" />
            <span>{seeding ? 'Memuat Contoh...' : 'Muat Contoh KD & IPK'}</span>
          </button>
        )}
        {filteredItems.length > 0 && (
          <>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak</span>
            </button>
          </>
        )}
        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Materi, KD &amp; IPK</span>
        </button>
      </div>
    </div>
  );
}
