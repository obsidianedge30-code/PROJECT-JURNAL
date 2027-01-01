import type { Dispatch, SetStateAction } from 'react';
import { Download, Plus, Printer } from 'lucide-react';
import type { KaldikEvent } from '../../types/pai';

interface KaldikHeaderProps {
  availableYears: string[];
  handleExportCsv: () => void;
  openNewForm: (presetDate?: string) => void;
  selectedYear: string;
  setSelectedYear: Dispatch<SetStateAction<string>>;
  yearEvents: KaldikEvent[];
}

export function KaldikHeader({
  availableYears,
  handleExportCsv,
  openNewForm,
  selectedYear,
  setSelectedYear,
  yearEvents,
}: KaldikHeaderProps) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Kalender Pendidikan (Kaldik)</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Unggah file PDF (termasuk PDF scan), foto/gambar, Word (.docx), Excel (.xlsx), PowerPoint (.pptx), HTML, CSV, atau teks Kaldik agar terbaca cermat menjadi kalender visual.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(e.target.value)}
          aria-label="Pilih Tahun Ajaran"
          className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white text-slate-700"
        >
          {availableYears.map((yr) => (
            <option key={yr} value={yr}>
              TA {yr}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => openNewForm()}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Agenda</span>
        </button>

        {yearEvents.length > 0 && (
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
              <span>Cetak Kaldik</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
