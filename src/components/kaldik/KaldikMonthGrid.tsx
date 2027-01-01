import type { Dispatch, SetStateAction } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { INDONESIAN_MONTHS, SHORT_WEEKDAYS, CATEGORY_STYLES, toIsoDate } from './kaldikHelpers';
import { formatIndonesianDate } from '../../lib/validation';
import type { KaldikEvent } from '../../types/pai';

interface KaldikMonthGridProps {
  academicMonths: { year: number; monthIndex: number; semester: 'Ganjil' | 'Genap'; label: string }[];
  deletingId: string | null;
  eventsByDate: Map<string, KaldikEvent[]>;
  handleDeleteSingle: (id: string) => void;
  monthStatsMap: Map<string, { effectiveDays: number; holidayDays: number; examDays: number; eventCount: number }>;
  openEditForm: (ev: KaldikEvent) => void;
  selectedDate: string;
  setSelectedDate: Dispatch<SetStateAction<string>>;
  workWeekMode: 5 | 6;
}

export function KaldikMonthGrid({
  academicMonths,
  deletingId,
  eventsByDate,
  handleDeleteSingle,
  monthStatsMap,
  openEditForm,
  selectedDate,
  setSelectedDate,
  workWeekMode,
}: KaldikMonthGridProps) {
  return (
<div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
  {academicMonths.map(({ year, monthIndex, semester, label }) => {
    const firstDow = new Date(year, monthIndex, 1).getDay(); // 0=Min .. 6=Sab
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const stats = monthStatsMap.get(`${year}-${monthIndex}`) || {
      effectiveDays: 0,
      holidayDays: 0,
      examDays: 0,
      eventCount: 0,
    };

    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDow; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);

    // Deduplicated events occurring within this month for the footer notes (authentic Kaldik style)
    const monthEventsMap = new Map<string, KaldikEvent>();
    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = toIsoDate(year, monthIndex, d);
      const dayEvs = eventsByDate.get(iso) || [];
      dayEvs.forEach((ev) => {
        if (!monthEventsMap.has(ev.id)) {
          monthEventsMap.set(ev.id, ev);
        }
      });
    }
    const monthEvents = Array.from(monthEventsMap.values()).sort((a, b) =>
      a.startDate.localeCompare(b.startDate)
    );

    return (
      <article
        key={`${year}-${monthIndex}`}
        className="bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden break-inside-avoid"
      >
        {/* Month Card Header */}
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">{label}</h3>
            <p className="text-[11px] text-slate-500">Semester {semester}</p>
          </div>
          <div className="text-right tabular-nums text-[11px] font-mono">
            <span className="font-semibold text-emerald-700">HE: {stats.effectiveDays}</span>
            {stats.holidayDays > 0 && (
              <span className="ml-2 font-semibold text-rose-700">Libur: {stats.holidayDays}</span>
            )}
          </div>
        </div>

        {/* 7-column Calendar Grid */}
        <div className="p-3">
          <div className="grid grid-cols-7 gap-1 mb-1.5 text-center">
            {SHORT_WEEKDAYS.map((wd, idx) => (
              <div
                key={wd}
                className={`text-[11px] font-semibold py-1 ${
                  idx === 0
                    ? 'text-rose-600'
                    : idx === 6 && workWeekMode === 5
                      ? 'text-slate-400'
                      : 'text-slate-600'
                }`}
              >
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, cellIdx) => {
              if (!day) {
                return <div key={`empty-${cellIdx}`} className="h-9 rounded-md bg-slate-50/40" />;
              }

              const iso = toIsoDate(year, monthIndex, day);
              const dow = cellIdx % 7;
              const dayEvs = eventsByDate.get(iso) || [];
              const topEv = dayEvs[0];
              const isSelected = selectedDate === iso;

              let cellClass =
                'bg-white border-slate-200 text-slate-800 hover:border-slate-400';
              if (topEv) {
                const st = CATEGORY_STYLES[topEv.category];
                cellClass = `${st.cellBg} ${st.cellBorder} ${st.cellText} font-semibold`;
              } else if (dow === 0) {
                cellClass = 'bg-rose-50/60 border-rose-200/70 text-rose-600';
              } else if (dow === 6 && workWeekMode === 5) {
                cellClass = 'bg-slate-50 border-slate-200/70 text-slate-400';
              }

              return (
                <button
                  key={iso}
                  type="button"
                  title={
                    dayEvs.length > 0
                      ? dayEvs.map((e) => `${e.category}: ${e.title}`).join('\n')
                      : formatIndonesianDate(iso)
                  }
                  onClick={() => setSelectedDate(iso)}
                  className={`h-9 rounded-md border flex flex-col items-center justify-center relative transition-colors tabular-nums text-xs ${cellClass} ${
                    isSelected ? 'ring-2 ring-slate-900 ring-offset-1' : ''
                  }`}
                >
                  <span>{day}</span>
                  {dayEvs.length > 0 && (
                    <span className="flex items-center gap-0.5 mt-0.5">
                      {dayEvs.slice(0, 3).map((e) => (
                        <span
                          key={e.id}
                          className={`w-1.5 h-1.5 rounded-xs ${CATEGORY_STYLES[e.category].swatch}`}
                        />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Month Agenda Footnotes (Just like printed Indonesian Kaldik PDFs) */}
        <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/40 flex-1 space-y-1.5">
          {monthEvents.length === 0 ? (
            <p className="text-[11px] text-slate-400">
              Tidak ada agenda khusus tercatat bulan ini.
            </p>
          ) : (
            monthEvents.map((ev) => {
              const st = CATEGORY_STYLES[ev.category];
              const startDay = Number(ev.startDate.slice(8, 10));
              const endDay = Number(ev.endDate.slice(8, 10));
              const startMonth = Number(ev.startDate.slice(5, 7)) - 1;
              const endMonth = Number(ev.endDate.slice(5, 7)) - 1;
              let dateLabel = `${startDay}`;
              if (ev.startDate !== ev.endDate) {
                dateLabel =
                  startMonth === endMonth
                    ? `${startDay}–${endDay}`
                    : `${startDay} ${INDONESIAN_MONTHS[startMonth].slice(0, 3)}–${endDay} ${INDONESIAN_MONTHS[endMonth].slice(0, 3)}`;
              }

              return (
                <div
                  key={ev.id}
                  className="flex items-start justify-between gap-2 text-[11px] leading-snug group"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedDate(ev.startDate)}
                    className="flex items-start gap-1.5 text-left text-slate-700 hover:text-slate-950 min-w-0"
                  >
                    <span
                      className={`w-2 h-2 rounded-xs shrink-0 mt-1 ${st.swatch}`}
                      aria-hidden="true"
                    />
                    <span className="font-mono font-semibold text-slate-900 shrink-0 tabular-nums">
                      {dateLabel}:
                    </span>
                    <span className="truncate">{ev.title}</span>
                  </button>
                  <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0 no-print">
                    <button
                      type="button"
                      onClick={() => openEditForm(ev)}
                      aria-label="Ubah agenda"
                      className="p-0.5 text-slate-400 hover:text-slate-800"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === ev.id}
                      onClick={() => handleDeleteSingle(ev.id)}
                      aria-label="Hapus agenda"
                      className="p-0.5 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </article>
    );
  })}
</div>
  );
}
