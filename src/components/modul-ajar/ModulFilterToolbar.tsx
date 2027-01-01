import { Search } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import { getSubjectTheme } from '../../lib/subjectTheme';
import type { ModulAjar, Textbook } from '../../types/pai';

interface ModulFilterToolbarProps {
  filterBookId: string;
  filterGrade: 'all' | '7' | '8' | '9';
  filterSemester: 'all' | 'Ganjil' | 'Genap';
  filterSubject: string;
  filteredModuls: ModulAjar[];
  onClearExternalFilter?: () => void;
  searchQuery: string;
  setFilterBookId: Dispatch<SetStateAction<string>>;
  setFilterGrade: Dispatch<SetStateAction<'all' | '7' | '8' | '9'>>;
  setFilterSemester: Dispatch<SetStateAction<'all' | 'Ganjil' | 'Genap'>>;
  setFilterSubject: Dispatch<SetStateAction<string>>;
  setSearchQuery: Dispatch<SetStateAction<string>>;
  subjects: string[];
  textbooks: Textbook[];
}

export function ModulFilterToolbar({
  filterBookId,
  filterGrade,
  filterSemester,
  filterSubject,
  filteredModuls,
  onClearExternalFilter,
  searchQuery,
  setFilterBookId,
  setFilterGrade,
  setFilterSemester,
  setFilterSubject,
  setSearchQuery,
  subjects,
  textbooks,
}: ModulFilterToolbarProps) {
  return (
    <div className="print:hidden bg-white border border-slate-200 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilterSubject('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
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
              className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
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

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari bab atau judul modul..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <select
            value={filterGrade}
            onChange={(e) => setFilterGrade(e.target.value as 'all' | '7' | '8' | '9')}
            aria-label="Filter Jenjang Kelas"
            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
          >
            <option value="all">Semua Kelas</option>
            <option value="7">Kelas VII (7)</option>
            <option value="8">Kelas VIII (8)</option>
            <option value="9">Kelas IX (9)</option>
          </select>

          <select
            value={filterSemester}
            onChange={(e) => setFilterSemester(e.target.value as 'all' | 'Ganjil' | 'Genap')}
            aria-label="Filter Semester"
            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
          >
            <option value="all">Semua Semester</option>
            <option value="Ganjil">Semester Ganjil</option>
            <option value="Genap">Semester Genap</option>
          </select>

          {textbooks.length > 0 && (
            <select
              value={filterBookId}
              onChange={(e) => {
                setFilterBookId(e.target.value);
                if (e.target.value === 'all') onClearExternalFilter?.();
              }}
              aria-label="Filter Sumber Buku"
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-700 max-w-[220px]"
            >
              <option value="all">Semua Sumber Buku</option>
              {textbooks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
          )}
        </div>

        <span className="text-xs text-slate-500 font-mono tabular-nums">
          {filteredModuls.length} Modul Ajar
        </span>
      </div>
    </div>
  );
}
