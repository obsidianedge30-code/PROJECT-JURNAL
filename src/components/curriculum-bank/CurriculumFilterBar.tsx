import { LayoutGrid, Search, Table2 } from 'lucide-react';
import { getSubjectTheme } from '../../lib/subjectTheme';
import type { Dispatch, SetStateAction } from 'react';
import type { CurriculumItem } from '../../types/pai';

interface CurriculumFilterBarProps {
  filterGrade: 'all' | '7' | '8' | '9';
  filterSemester: 'all' | 'Ganjil' | 'Genap';
  filterSubject: string;
  filteredItems: CurriculumItem[];
  searchQuery: string;
  setFilterGrade: Dispatch<SetStateAction<'all' | '7' | '8' | '9'>>;
  setFilterSemester: Dispatch<SetStateAction<'all' | 'Ganjil' | 'Genap'>>;
  setFilterSubject: Dispatch<SetStateAction<string>>;
  setSearchQuery: Dispatch<SetStateAction<string>>;
  setViewMode: Dispatch<SetStateAction<'cards' | 'table'>>;
  subjects: string[];
  totalJp: number;
  viewMode: 'cards' | 'table';
}

export function CurriculumFilterBar({
  filterGrade,
  filterSemester,
  filterSubject,
  filteredItems,
  searchQuery,
  setFilterGrade,
  setFilterSemester,
  setFilterSubject,
  setSearchQuery,
  setViewMode,
  subjects,
  totalJp,
  viewMode,
}: CurriculumFilterBarProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 no-print">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilterSubject('all')}
          className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
            filterSubject === 'all'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
          }`}
        >
          Semua Mapel
        </button>
        {subjects.map((subj) => {
          const theme = getSubjectTheme(subj, subjects);
          const active = filterSubject === subj;
          return (
            <button
              key={subj}
              type="button"
              onClick={() => setFilterSubject(subj)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                active ? theme.activeSegment : theme.inactiveSegment
              }`}
            >
              <span
                className={`w-2 h-2 rounded-xs shrink-0 ${active ? 'bg-white' : theme.swatchBg}`}
                aria-hidden="true"
              />
              <span>{subj}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari materi, KD, kode, atau indikator IPK..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <select
            value={filterGrade}
            onChange={(e) => setFilterGrade(e.target.value as 'all' | '7' | '8' | '9')}
            aria-label="Filter Jenjang Kelas"
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
          >
            <option value="all">Semua Jenjang (VII–IX)</option>
            <option value="7">Kelas VII (7)</option>
            <option value="8">Kelas VIII (8)</option>
            <option value="9">Kelas IX (9)</option>
          </select>

          <select
            value={filterSemester}
            onChange={(e) => setFilterSemester(e.target.value as 'all' | 'Ganjil' | 'Genap')}
            aria-label="Filter Semester"
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
          >
            <option value="all">Semua Semester</option>
            <option value="Ganjil">Semester Ganjil</option>
            <option value="Genap">Semester Genap</option>
          </select>
        </div>

        <div className="flex items-center justify-between lg:justify-end gap-3">
          <span className="text-xs text-slate-500 tabular-nums font-mono">
            {filteredItems.length} paket · {totalJp} JP
          </span>
          <div className="inline-flex border border-slate-300 rounded-lg overflow-hidden bg-white">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'cards'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Kartu</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'table'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Tabel</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
