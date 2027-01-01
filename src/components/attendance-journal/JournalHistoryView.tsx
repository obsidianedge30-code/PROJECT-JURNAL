import type { Dispatch, SetStateAction } from 'react';
import { BookOpen } from 'lucide-react';
import type { ClassRoom, TeachingJournal } from '../../types/pai';

interface JournalHistoryProps {
  classes: ClassRoom[];
  filterJournalClassId: string;
  filterJournalElement: string;
  filterJournalSubject: string;
  filteredJournals: TeachingJournal[];
  handleDeleteJournalRow: (id: string) => void;
  handleExportJournalCsv: () => void;
  jDeletingId: string | null;
  openEditJournalModal: (item: TeachingJournal) => void;
  openNewJournalModal: () => void;
  setFilterJournalClassId: Dispatch<SetStateAction<string>>;
  setFilterJournalElement: Dispatch<SetStateAction<string>>;
  setFilterJournalSubject: Dispatch<SetStateAction<string>>;
  subjects: string[];
}

import { JournalHistoryCard } from './JournalHistoryCard';
import { JournalHistoryToolbar } from './JournalHistoryToolbar';

export function JournalHistoryView({
  classes,
  filterJournalClassId,
  filterJournalElement,
  filterJournalSubject,
  filteredJournals,
  handleDeleteJournalRow,
  handleExportJournalCsv,
  jDeletingId,
  openEditJournalModal,
  openNewJournalModal,
  setFilterJournalClassId,
  setFilterJournalElement,
  setFilterJournalSubject,
  subjects,
}: JournalHistoryProps) {
  return (
    <div className="space-y-4">
      <JournalHistoryToolbar
        classes={classes}
        filterJournalClassId={filterJournalClassId}
        filterJournalElement={filterJournalElement}
        filterJournalSubject={filterJournalSubject}
        filteredJournals={filteredJournals}
        handleExportJournalCsv={handleExportJournalCsv}
        openNewJournalModal={openNewJournalModal}
        setFilterJournalClassId={setFilterJournalClassId}
        setFilterJournalElement={setFilterJournalElement}
        setFilterJournalSubject={setFilterJournalSubject}
        subjects={subjects}
      />

      {filteredJournals.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-800">Belum Ada Riwayat Jurnal Mengajar</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Simpan pertemuan di tab Catat Pertemuan untuk otomatis mencatat Absensi &amp; Jurnal sekaligus, atau klik Tulis Jurnal Manual.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredJournals.map((item) => (
            <JournalHistoryCard
              key={item.id}
              item={item}
              subjects={subjects}
              handleDeleteJournalRow={handleDeleteJournalRow}
              jDeletingId={jDeletingId}
              openEditJournalModal={openEditJournalModal}
            />
          ))}
        </div>
      )}
    </div>
  );
}
