import type { Dispatch, SetStateAction } from 'react';
import { Download, Plus, Printer } from 'lucide-react';
import { PAI_ELEMENTS, subjectUsesPaiElements } from '../../types/pai';
import type { ClassRoom, TeachingJournal } from '../../types/pai';

interface JournalHistoryToolbarProps {
  classes: ClassRoom[];
  filterJournalClassId: string;
  filterJournalElement: string;
  filterJournalSubject: string;
  filteredJournals: TeachingJournal[];
  handleExportJournalCsv: () => void;
  openNewJournalModal: () => void;
  setFilterJournalClassId: Dispatch<SetStateAction<string>>;
  setFilterJournalElement: Dispatch<SetStateAction<string>>;
  setFilterJournalSubject: Dispatch<SetStateAction<string>>;
  subjects: string[];
}

export function JournalHistoryToolbar({
  classes,
  filterJournalClassId,
  filterJournalElement,
  filterJournalSubject,
  filteredJournals,
  handleExportJournalCsv,
  openNewJournalModal,
  setFilterJournalClassId,
  setFilterJournalElement,
  setFilterJournalSubject,
  subjects,
}: JournalHistoryToolbarProps) {
  return (
  <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
    <div className="flex flex-wrap items-center gap-2">
      <select
        value={filterJournalSubject}
        onChange={(e) => {
          setFilterJournalSubject(e.target.value);
          if (!subjectUsesPaiElements(e.target.value)) setFilterJournalElement('all');
        }}
        className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
      >
        <option value="all">Semua Mapel</option>
        {subjects.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>

      <select
        value={filterJournalClassId}
        onChange={(e) => setFilterJournalClassId(e.target.value)}
        className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
      >
        <option value="all">Semua Kelas</option>
        {classes.map((c) => (
          <option key={c.id} value={c.id}>Kelas {c.name}</option>
        ))}
      </select>

      {(filterJournalSubject === 'all' || subjectUsesPaiElements(filterJournalSubject)) && (
        <select
          value={filterJournalElement}
          onChange={(e) => setFilterJournalElement(e.target.value)}
          className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
        >
          <option value="all">Semua Elemen PAI</option>
          {PAI_ELEMENTS.map((el) => (
            <option key={el} value={el}>{el}</option>
          ))}
        </select>
      )}
    </div>

    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleExportJournalCsv}
        disabled={filteredJournals.length === 0}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-50"
      >
        <Download className="w-3.5 h-3.5" />
        <span>CSV</span>
      </button>
      <button
        type="button"
        onClick={() => window.print()}
        disabled={filteredJournals.length === 0}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-50"
      >
        <Printer className="w-3.5 h-3.5" />
        <span>Cetak</span>
      </button>
      <button
        type="button"
        disabled={classes.length === 0}
        onClick={openNewJournalModal}
        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg disabled:opacity-50"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>Tulis Jurnal Manual</span>
      </button>
    </div>
  </div>
  );
}
