import { CalendarDays, ClipboardCheck, Pencil, Trash2 } from 'lucide-react';
import { DAYS_OF_WEEK, type ClassRoom, type DayOfWeek, type TeachingSchedule, type WorkspaceTab } from '../../types/pai';
import { getSubjectTheme } from '../../lib/subjectTheme';

interface WeeklyScheduleGridProps {
  classes: ClassRoom[];
  deletingId: string | null;
  filtered: TeachingSchedule[];
  handleDelete: (id: string) => void;
  onNavigateWithClass: (tab: WorkspaceTab, classId: string, subject?: string) => void;
  openEditForm: (item: TeachingSchedule) => void;
  openNewForm: (presetDay?: DayOfWeek) => void;
  subjects: string[];
}

export function WeeklyScheduleGrid({
  classes,
  deletingId,
  filtered,
  handleDelete,
  onNavigateWithClass,
  openEditForm,
  openNewForm,
  subjects,
}: WeeklyScheduleGridProps) {
  return (
    <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
      {DAYS_OF_WEEK.map((day) => {
        const dayItems = filtered
          .filter((s) => s.dayOfWeek === day)
          .sort((a, b) => a.periodStart - b.periodStart);

        return (
          <div
            key={day}
            className="bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-emerald-700" />
                <h3 className="text-sm font-semibold text-slate-900">{day}</h3>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-500 tabular-nums">
                  {dayItems.length} jadwal
                </span>
                {classes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => openNewForm(day)}
                    className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
                  >
                    + Tambah
                  </button>
                )}
              </div>
            </div>

            {dayItems.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                Belum ada jadwal di hari {day}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {dayItems.map((item) => {
                  const itemSubject = item.subject || subjects[0];
                  const theme = getSubjectTheme(itemSubject, subjects);
                  return (
                    <div key={item.id} className={`p-4 space-y-2.5 transition-colors ${theme.rowTint}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            Kelas {item.className}
                          </p>
                          <p className={`inline-flex items-center gap-1.5 text-xs font-semibold mt-0.5 ${theme.subTextAccent}`}>
                            <span className={`w-2 h-2 rounded-xs shrink-0 ${theme.swatchBg}`} aria-hidden="true" />
                            <span>{itemSubject}</span>
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5 tabular-nums font-mono">
                            Jam {item.periodStart}–{item.periodEnd} · {item.timeStart}–{item.timeEnd}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditForm(item)}
                            aria-label="Ubah jadwal"
                            className="p-1.5 text-slate-400 hover:text-slate-700 rounded"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === item.id}
                            onClick={() => handleDelete(item.id)}
                            aria-label="Hapus jadwal"
                            className="p-1.5 text-slate-400 hover:text-rose-600 disabled:opacity-40 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      {(item.room || item.topicNote) && (
                        <p className="text-xs text-slate-600">
                          {[item.room, item.topicNote].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onNavigateWithClass('jurnal', item.classId, itemSubject)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${theme.softButton}`}
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          <span>Absensi &amp; Jurnal</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
