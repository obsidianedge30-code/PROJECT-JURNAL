import type { Dispatch, SetStateAction } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { CATEGORY_STYLES } from './kaldikHelpers';
import { formatIndonesianDate } from '../../lib/validation';
import type { KaldikEvent } from '../../types/pai';

interface KaldikDayBarProps {
  deletingId: string | null;
  handleDeleteSingle: (id: string) => void;
  openEditForm: (ev: KaldikEvent) => void;
  openNewForm: (presetDate?: string) => void;
  selectedDate: string;
  selectedDateEvents: KaldikEvent[];
  setSelectedDate: Dispatch<SetStateAction<string>>;
}

export function KaldikSelectedDay({
  deletingId,
  handleDeleteSingle,
  openEditForm,
  openNewForm,
  selectedDate,
  selectedDateEvents,
  setSelectedDate,
}: KaldikDayBarProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 no-print">
      <div className="space-y-2 flex-1">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-bold text-slate-900">
            Detail Tanggal: {formatIndonesianDate(selectedDate)}
          </h3>
          <button
            type="button"
            onClick={() => setSelectedDate('')}
            className="text-xs text-slate-400 hover:text-slate-700"
          >
            Tutup
          </button>
        </div>
        {selectedDateEvents.length === 0 ? (
          <p className="text-xs text-slate-500">
            Tidak ada agenda khusus tercatat pada tanggal ini (Hari Efektif normal sesuai pola hari sekolah).
          </p>
        ) : (
          <div className="space-y-2">
            {selectedDateEvents.map((ev) => {
              const st = CATEGORY_STYLES[ev.category];
              return (
                <div
                  key={ev.id}
                  className={`p-3 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${st.badgeBg} ${st.badgeBorder}`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`w-2 h-2 rounded-xs shrink-0 ${st.swatch}`} aria-hidden="true" />
                      <span className={`text-xs font-bold ${st.badgeText}`}>{ev.category}</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-sm font-semibold text-slate-900">{ev.title}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 tabular-nums">
                      {ev.startDate === ev.endDate
                        ? formatIndonesianDate(ev.startDate)
                        : `${formatIndonesianDate(ev.startDate)} – ${formatIndonesianDate(ev.endDate)}`}
                      {ev.notes ? ` · ${ev.notes}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditForm(ev)}
                      aria-label="Ubah agenda"
                      className="p-1.5 text-slate-600 hover:text-slate-900 bg-white/80 rounded"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === ev.id}
                      onClick={() => handleDeleteSingle(ev.id)}
                      aria-label="Hapus agenda"
                      className="p-1.5 text-slate-600 hover:text-rose-700 bg-white/80 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={() => openNewForm(selectedDate)}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg whitespace-nowrap shrink-0"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>Tambah di Tanggal Ini</span>
      </button>
    </div>
  );
}
