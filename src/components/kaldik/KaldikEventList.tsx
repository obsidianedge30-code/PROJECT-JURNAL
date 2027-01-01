import type { Dispatch, SetStateAction } from 'react';
import { Calendar, Pencil, Search, Trash2 } from 'lucide-react';
import { CATEGORY_STYLES } from './kaldikHelpers';
import { formatIndonesianDate } from '../../lib/validation';
import type { KaldikEvent } from '../../types/pai';

interface KaldikEventListProps {
  deletingId: string | null;
  filteredEvents: KaldikEvent[];
  handleDeleteSingle: (id: string) => void;
  openEditForm: (ev: KaldikEvent) => void;
  searchQuery: string;
  selectedYear: string;
  setSearchQuery: Dispatch<SetStateAction<string>>;
}

export function KaldikEventList({
  deletingId,
  filteredEvents,
  handleDeleteSingle,
  openEditForm,
  searchQuery,
  selectedYear,
  setSearchQuery,
}: KaldikEventListProps) {
  return (
<section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
  <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
    <div className="relative flex-1 max-w-md">
      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
      <input
        type="text"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Cari agenda, ujian, atau hari libur..."
        className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
      />
    </div>
    <span className="text-xs text-slate-500 tabular-nums">
      Menampilkan {filteredEvents.length} agenda pada TA {selectedYear}
    </span>
  </div>

  {filteredEvents.length === 0 ? (
    <div className="p-10 text-center space-y-2">
      <Calendar className="w-8 h-8 text-slate-300 mx-auto" />
      <p className="text-sm font-medium text-slate-700">
        Belum ada agenda Kalender Pendidikan untuk filter ini
      </p>
      <p className="text-xs text-slate-500">
        Unggah file PDF/gambar/Word/Excel Kaldik di atas atau tambahkan agenda secara manual.
      </p>
    </div>
  ) : (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-sm">
        <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
          <tr>
            <th className="py-3 px-4 font-semibold">Tanggal</th>
            <th className="py-3 px-4 font-semibold">Semester</th>
            <th className="py-3 px-4 font-semibold">Kategori</th>
            <th className="py-3 px-4 font-semibold">Agenda / Kegiatan</th>
            <th className="py-3 px-4 font-semibold">Keterangan</th>
            <th className="py-3 px-4 text-right font-semibold no-print">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {filteredEvents.map((ev) => {
            const st = CATEGORY_STYLES[ev.category];
            return (
              <tr key={ev.id} className="hover:bg-slate-50/70">
                <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                  {ev.startDate === ev.endDate
                    ? formatIndonesianDate(ev.startDate)
                    : `${formatIndonesianDate(ev.startDate)} – ${formatIndonesianDate(ev.endDate)}`}
                </td>
                <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                  {ev.semester}
                </td>
                <td className="py-3 px-4 whitespace-nowrap">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border ${st.badgeBg} ${st.badgeText} ${st.badgeBorder}`}
                  >
                    <span className={`w-2 h-2 rounded-xs shrink-0 ${st.swatch}`} aria-hidden="true" />
                    <span>{ev.category}</span>
                  </span>
                </td>
                <td className="py-3 px-4 font-medium text-slate-900">{ev.title}</td>
                <td className="py-3 px-4 text-xs text-slate-500">
                  {ev.notes || '—'}
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap no-print">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditForm(ev)}
                      aria-label="Ubah agenda"
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === ev.id}
                      onClick={() => handleDeleteSingle(ev.id)}
                      aria-label="Hapus agenda"
                      className="p-1.5 text-slate-400 hover:text-rose-600 disabled:opacity-40 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  )}
</section>
  );
}
