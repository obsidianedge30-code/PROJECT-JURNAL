import { CalendarDays, ClipboardCheck } from 'lucide-react';
import { getSubjectTheme } from '../../lib/subjectTheme';
import { formatIndonesianDate } from '../../lib/validation';
import type { TeachingSchedule, WorkspaceTab } from '../../types/pai';

interface TodaySchedulePanelProps {
  onNavigate: (tab: WorkspaceTab, classId?: string, subject?: string) => void;
  schedules: TeachingSchedule[];
  subjects: string[];
  todayIso: string;
  todayName: string;
  todaySchedules: TeachingSchedule[];
}

export function TodaySchedulePanel({
  onNavigate,
  schedules,
  subjects,
  todayIso,
  todayName,
  todaySchedules,
}: TodaySchedulePanelProps) {
  return (
    <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Jadwal Mengajar Hari Ini
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {todayName}, {formatIndonesianDate(todayIso)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('jadwal')}
          className="text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
        >
          Lihat Semua
        </button>
      </div>

      {todaySchedules.length === 0 ? (
        <div className="py-8 text-center space-y-3">
          <CalendarDays className="w-8 h-8 text-slate-300 mx-auto" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-700">
              Tidak ada jadwal mengajar pada hari {todayName}
            </p>
            <p className="text-xs text-slate-500">
              {schedules.length === 0
                ? 'Anda belum menambahkan jadwal mingguan.'
                : 'Buka tab Jadwal Mengajar untuk melihat jadwal hari lainnya.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('jadwal')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
          >
            Kelola Jadwal Mingguan
          </button>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 -mx-6">
          {todaySchedules.map((sch) => {
            const schSubject = sch.subject || subjects[0];
            const theme = getSubjectTheme(schSubject, subjects);
            return (
              <div key={sch.id} className={`px-6 py-4 space-y-2.5 transition-colors ${theme.rowTint}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Kelas {sch.className}
                    </p>
                    <p className={`inline-flex items-center gap-1.5 text-xs font-semibold mt-0.5 ${theme.subTextAccent}`}>
                      <span className={`w-2 h-2 rounded-xs shrink-0 ${theme.swatchBg}`} aria-hidden="true" />
                      <span>{schSubject}</span>
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      Jam ke-{sch.periodStart}–{sch.periodEnd} · {sch.timeStart}–{sch.timeEnd}
                      {sch.room ? ` · ${sch.room}` : ''}
                    </p>
                  </div>
                </div>
                {sch.topicNote && (
                  <p className="text-xs text-slate-600">{sch.topicNote}</p>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('jurnal', sch.classId, schSubject)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${theme.softButton}`}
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
    </section>
  );
}
