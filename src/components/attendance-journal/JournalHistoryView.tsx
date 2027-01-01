import type { Dispatch, SetStateAction } from 'react';
import { BookOpen, Download, Pencil, Plus, Printer, Trash2 } from 'lucide-react';
import { getSubjectTheme } from '../../lib/subjectTheme';
import { formatIndonesianDate } from '../../lib/validation';
import { PAI_ELEMENTS, subjectUsesPaiElements } from '../../types/pai';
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
          {filteredJournals.map((item) => {
            const itemSubject = item.subject || subjects[0];
            const cardTheme = getSubjectTheme(itemSubject, subjects);
            return (
              <article
                key={item.id}
                className={`bg-white border rounded-xl overflow-hidden ${cardTheme.borderTint}`}
              >
                <div
                  className={`px-6 py-4 border-b flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${cardTheme.surfaceTint} ${cardTheme.headerBorderTint}`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span className="font-mono tabular-nums">
                        {formatIndonesianDate(item.date)}
                      </span>
                      <span>·</span>
                      <span className="font-semibold text-slate-900">Kelas {item.className}</span>
                      <span>·</span>
                      <span className={`font-semibold ${cardTheme.subTextAccent}`}>
                        {itemSubject}
                      </span>
                      <span>·</span>
                      <span>{item.periodRange}</span>
                      {subjectUsesPaiElements(itemSubject) && item.elementPai !== 'Umum' && (
                        <>
                          <span>·</span>
                          <span className="font-medium text-slate-700">{item.elementPai}</span>
                        </>
                      )}
                      {item.attendanceSummary && (
                        <>
                          <span>·</span>
                          <span className="font-mono tabular-nums">{item.attendanceSummary}</span>
                        </>
                      )}
                    </div>
                    <h3 className={`text-base font-semibold ${cardTheme.textAccent}`}>
                      {item.topic}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 no-print">
                    <button
                      type="button"
                      onClick={() => openEditJournalModal(item)}
                      aria-label="Ubah jurnal"
                      className="p-2 text-slate-400 hover:text-slate-700 rounded-lg"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={jDeletingId === item.id}
                      onClick={() => void handleDeleteJournalRow(item.id)}
                      aria-label="Hapus jurnal"
                      className="p-2 text-slate-400 hover:text-rose-600 disabled:opacity-40 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-6 space-y-4 text-sm">
                  <div className="grid md:grid-cols-2 gap-5">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-500 mb-1">
                        Tujuan Pembelajaran
                      </h4>
                      <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                        {item.learningObjective}
                      </p>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-slate-500 mb-1">
                        Kegiatan Pembelajaran
                      </h4>
                      <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                        {item.activities}
                      </p>
                    </div>
                  </div>

                  {(item.reflection || item.followUp) && (
                    <div className="grid md:grid-cols-2 gap-5 pt-3 border-t border-slate-100">
                      {item.reflection && (
                        <div>
                          <h4 className="text-xs font-semibold text-slate-500 mb-1">
                            Refleksi Guru
                          </h4>
                          <p className="text-slate-600 leading-relaxed">{item.reflection}</p>
                        </div>
                      )}
                      {item.followUp && (
                        <div>
                          <h4 className="text-xs font-semibold text-slate-500 mb-1">
                            Rencana Tindak Lanjut
                          </h4>
                          <p className="text-slate-600 leading-relaxed">{item.followUp}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
