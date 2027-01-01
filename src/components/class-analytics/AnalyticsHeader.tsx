import type { Dispatch, SetStateAction } from 'react';
import { BarChart3, Download } from 'lucide-react';

interface AnalyticsHeaderProps {
  handleExportCsv: () => void;
  setViewScope: Dispatch<SetStateAction<'semua' | 'perkelas'>>;
  viewScope: 'semua' | 'perkelas';
}

export function AnalyticsHeader({
  handleExportCsv,
  setViewScope,
  viewScope,
}: AnalyticsHeaderProps) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div>
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-emerald-100/70 text-emerald-800 text-xs font-semibold mb-1.5">
          <BarChart3 className="w-3.5 h-3.5" />
          <span>Pusat Kendali &amp; Supervisi Pembelajaran</span>
        </div>
        <h2 className="text-xl font-bold text-slate-900">Analisis &amp; Rangkuman Pembelajaran</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Pantau progres materi, deteksi kelas yang tertinggal, serta rangkuman presensi dan ketuntasan nilai secara sistematis.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {/* Switcher Semua Kelas vs Per Kelas */}
        <div className="inline-flex p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setViewScope('semua')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              viewScope === 'semua'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Semua Kelas (Komparasi)
          </button>
          <button
            type="button"
            onClick={() => setViewScope('perkelas')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              viewScope === 'perkelas'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Detail Per Kelas
          </button>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 text-slate-600" />
          <span>Ekspor Ringkasan (CSV)</span>
        </button>
      </div>
    </div>
  );
}
