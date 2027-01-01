import type { Dispatch, SetStateAction } from 'react';
import { Calendar, CalendarRange } from 'lucide-react';
import { CATEGORY_STYLES } from './kaldikHelpers';
import { KALDIK_CATEGORIES } from '../../types/pai';
import type { KaldikEvent, TeacherProfile } from '../../types/pai';

interface KaldikSummaryProps {
  categoryFilter: string;
  clearingYear: boolean;
  confirmClearYear: boolean;
  filteredEvents: KaldikEvent[];
  handleClearYear: () => void;
  profile: TeacherProfile | null;
  selectedYear: string;
  semesterFilter: 'all' | 'Ganjil' | 'Genap';
  setCategoryFilter: Dispatch<SetStateAction<string>>;
  setConfirmClearYear: Dispatch<SetStateAction<boolean>>;
  setSemesterFilter: Dispatch<SetStateAction<'all' | 'Ganjil' | 'Genap'>>;
  setViewMode: Dispatch<SetStateAction<'kalendar' | 'daftar'>>;
  setWorkWeekMode: Dispatch<SetStateAction<5 | 6>>;
  totalStats: { effective: number; holidays: number; exams: number; weeks: string };
  viewMode: 'kalendar' | 'daftar';
  workWeekMode: 5 | 6;
  yearEvents: KaldikEvent[];
}

export function KaldikSummaryBar({
  categoryFilter,
  clearingYear,
  confirmClearYear,
  filteredEvents,
  handleClearYear,
  profile,
  selectedYear,
  semesterFilter,
  setCategoryFilter,
  setConfirmClearYear,
  setSemesterFilter,
  setViewMode,
  setWorkWeekMode,
  totalStats,
  viewMode,
  workWeekMode,
  yearEvents,
}: KaldikSummaryProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Print Kop */}
      <div className="hidden print:block p-6 border-b border-slate-200">
        <h1 className="text-lg font-bold text-slate-900">
          KALENDER PENDIDIKAN TAHUN AJARAN {selectedYear}
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          {profile?.schoolName || 'Sekolah Menengah Pertama'} · Guru Pengampu: {profile?.name || 'Guru PAI'}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 border-b border-slate-200">
        <div className="p-4 sm:p-5">
          <p className="text-xs text-slate-500">Total Hari Efektif ({workWeekMode} Hari/Mgg)</p>
          <p className="text-2xl font-bold text-emerald-700 tabular-nums font-mono mt-1">
            {totalStats.effective} <span className="text-xs font-normal text-slate-500">hari</span>
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-slate-500">Perkiraan Pekan Efektif</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums font-mono mt-1">
            {totalStats.weeks} <span className="text-xs font-normal text-slate-500">pekan</span>
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-slate-500">Hari Libur (Hari Kerja)</p>
          <p className="text-2xl font-bold text-rose-700 tabular-nums font-mono mt-1">
            {totalStats.holidays} <span className="text-xs font-normal text-slate-500">hari</span>
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-slate-500">Agenda Kaldik Tercatat</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums font-mono mt-1">
            {filteredEvents.length} <span className="text-xs font-normal text-slate-500">agenda</span>
          </p>
        </div>
      </div>

      {/* Toolbar: View Switcher + Semester + Work Week + Legend */}
      <div className="p-4 sm:px-5 space-y-4 bg-slate-50/70">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 no-print">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('kalendar')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                viewMode === 'kalendar'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Tampilan Matriks Kaldik</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('daftar')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                viewMode === 'daftar'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              <CalendarRange className="w-3.5 h-3.5" />
              <span>Daftar Agenda ({filteredEvents.length})</span>
            </button>

            <span className="text-slate-300 mx-1 hidden sm:inline">|</span>

            {(['all', 'Ganjil', 'Genap'] as const).map((sem) => (
              <button
                key={sem}
                type="button"
                onClick={() => setSemesterFilter(sem)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  semesterFilter === sem
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {sem === 'all' ? '12 Bulan (Full)' : `Semester ${sem}`}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter Kategori Kaldik"
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
            >
              <option value="all">Semua Kategori</option>
              {KALDIK_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={workWeekMode}
              onChange={(e) => setWorkWeekMode(Number(e.target.value) as 5 | 6)}
              aria-label="Pola Hari Sekolah"
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
            >
              <option value={5}>5 Hari Sekolah (Sen–Jum)</option>
              <option value={6}>6 Hari Sekolah (Sen–Sab)</option>
            </select>

            {yearEvents.length > 0 && !confirmClearYear && (
              <button
                type="button"
                onClick={() => setConfirmClearYear(true)}
                className="px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
              >
                Kosongkan TA {selectedYear}
              </button>
            )}
            {confirmClearYear && (
              <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-lg">
                <span className="text-xs text-rose-900">Hapus semua?</span>
                <button
                  type="button"
                  disabled={clearingYear}
                  onClick={handleClearYear}
                  className="px-2 py-0.5 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded"
                >
                  {clearingYear ? '...' : 'Ya'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearYear(false)}
                  className="px-2 py-0.5 text-xs text-slate-600 hover:text-slate-900"
                >
                  Batal
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 border-t border-slate-200/80 text-xs">
          <span className="font-semibold text-slate-600">Legenda Warna:</span>
          {KALDIK_CATEGORIES.map((cat) => (
            <span key={cat} className="inline-flex items-center gap-1.5 text-slate-700">
              <span className={`w-3 h-3 rounded-xs shrink-0 ${CATEGORY_STYLES[cat].swatch}`} aria-hidden="true" />
              <span>{cat}</span>
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5 text-slate-500">
            <span className="w-3 h-3 rounded-xs shrink-0 bg-rose-50 border border-rose-200" aria-hidden="true" />
            <span>Hari Minggu</span>
          </span>
        </div>
      </div>
    </div>
  );
}
