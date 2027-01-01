import { Pencil, Trash2 } from 'lucide-react';
import { getSubjectTheme } from '../../lib/subjectTheme';
import { formatIndonesianDate } from '../../lib/validation';
import { subjectUsesPaiElements } from '../../types/pai';
import type { TeachingJournal } from '../../types/pai';

interface JournalHistoryCardProps {
  item: TeachingJournal;
  subjects: string[];
  handleDeleteJournalRow: (id: string) => void;
  jDeletingId: string | null;
  openEditJournalModal: (item: TeachingJournal) => void;
}

export function JournalHistoryCard({
  item,
  subjects,
  handleDeleteJournalRow,
  jDeletingId,
  openEditJournalModal,
}: JournalHistoryCardProps) {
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
}
