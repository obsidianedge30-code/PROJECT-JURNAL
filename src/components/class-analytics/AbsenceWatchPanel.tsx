import type { Dispatch, SetStateAction } from 'react';
import { Download } from 'lucide-react';
import type { CrossClassAbsenceRow } from './analyticsTypes';
import type { ClassRoom, WorkspaceTab } from '../../types/pai';

interface AbsenceWatchPanelProps {
  absenceClassFilter: string;
  absenceFilter: 'pantauan' | 'alpa' | 'izin_sakit' | 'semua_absen';
  absenceSearch: string;
  activeSubject: string;
  classes: ClassRoom[];
  crossClassAbsenceRows: CrossClassAbsenceRow[];
  filteredAbsenceRows: CrossClassAbsenceRow[];
  handleExportAbsenceCsv: () => void;
  loadingData: boolean;
  onNavigateTab: (tab: WorkspaceTab, classId?: string, subject?: string) => void;
  onSelectClass: (classId: string) => void;
  setAbsenceClassFilter: Dispatch<SetStateAction<string>>;
  setAbsenceFilter: Dispatch<SetStateAction<'pantauan' | 'alpa' | 'izin_sakit' | 'semua_absen'>>;
  setAbsenceSearch: Dispatch<SetStateAction<string>>;
}

export function AbsenceWatchPanel({
  absenceClassFilter,
  absenceFilter,
  absenceSearch,
  activeSubject,
  classes,
  crossClassAbsenceRows,
  filteredAbsenceRows,
  handleExportAbsenceCsv,
  loadingData,
  onNavigateTab,
  onSelectClass,
  setAbsenceClassFilter,
  setAbsenceFilter,
  setAbsenceSearch,
}: AbsenceWatchPanelProps) {
  return (
    <>
    {/* IDENTIFIKASI SISWA SERING TIDAK MASUK (ALPA, IZIN, SAKIT) */}
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
      <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Identifikasi Siswa Sering Tidak Masuk (Alpa, Izin &amp; Sakit)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {loadingData
              ? 'Memuat catatan presensi...'
              : `${crossClassAbsenceRows.filter((r) => r.isFlagged).length} siswa perlu pantauan khusus · ${crossClassAbsenceRows.length} siswa pernah tidak hadir pada mapel ${activeSubject}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={absenceSearch}
            onChange={(e) => setAbsenceSearch(e.target.value)}
            placeholder="Cari nama siswa..."
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-800 w-44"
          />
          <select
            value={absenceClassFilter}
            onChange={(e) => setAbsenceClassFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-800"
          >
            <option value="ALL">Semua Kelas</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                Kelas {c.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleExportAbsenceCsv}
            disabled={filteredAbsenceRows.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor Daftar</span>
          </button>
        </div>
      </div>

      <div className="px-4 py-2.5 bg-white border-b border-slate-100 flex flex-wrap items-center gap-2">
        {(
          [
            {
              id: 'pantauan',
              label: `Perlu Pantauan (${crossClassAbsenceRows.filter((r) => r.isFlagged).length})`,
            },
            {
              id: 'alpa',
              label: `Ada Alpa (${crossClassAbsenceRows.filter((r) => r.a >= 1).length})`,
            },
            {
              id: 'izin_sakit',
              label: `Sering Izin / Sakit (${crossClassAbsenceRows.filter((r) => r.i >= 2 || r.s >= 2 || r.s + r.i >= 3).length})`,
            },
            {
              id: 'semua_absen',
              label: `Semua Tidak Masuk (${crossClassAbsenceRows.length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setAbsenceFilter(tab.id)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              absenceFilter === tab.id
                ? 'bg-emerald-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filteredAbsenceRows.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-500">
          Tidak ada siswa yang masuk kriteria filter ketidakhadiran saat ini.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100/70 text-slate-600 font-semibold">
                <th className="py-2.5 px-4 w-12 text-center">No</th>
                <th className="py-2.5 px-4">Nama Siswa</th>
                <th className="py-2.5 px-4">Kelas</th>
                <th className="py-2.5 px-3 text-center">Hadir</th>
                <th className="py-2.5 px-3 text-center">Sakit</th>
                <th className="py-2.5 px-3 text-center">Izin</th>
                <th className="py-2.5 px-3 text-center">Alpa</th>
                <th className="py-2.5 px-3 text-center">Total Absen</th>
                <th className="py-2.5 px-3 text-center">Kehadiran</th>
                <th className="py-2.5 px-4">Status Pantauan</th>
                <th className="py-2.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAbsenceRows.map((row, idx) => (
                <tr key={`${row.classRoom.id}_${row.student.id}`} className="hover:bg-slate-50/80">
                  <td className="py-2.5 px-4 text-center font-mono text-slate-400">{idx + 1}</td>
                  <td className="py-2.5 px-4 font-semibold text-slate-900">{row.student.name}</td>
                  <td className="py-2.5 px-4 text-slate-700 font-medium">{row.classRoom.name}</td>
                  <td className="py-2.5 px-3 text-center font-mono tabular-nums text-emerald-700 font-semibold">
                    {row.h}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono tabular-nums text-amber-700 font-semibold">
                    {row.s}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono tabular-nums text-sky-700 font-semibold">
                    {row.i}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono tabular-nums text-rose-700 font-bold">
                    {row.a}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono tabular-nums text-slate-800 font-semibold">
                    {row.missed} / {row.total}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono tabular-nums font-semibold">
                    <span
                      className={
                        row.pct < 75
                          ? 'text-rose-700'
                          : row.pct < 90
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }
                    >
                      {row.pct}%
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-semibold">
                    {row.tier === 'alpa_berulang' ? (
                      <span className="text-rose-700">Alpa Berulang ({row.a}x)</span>
                    ) : row.tier === 'ada_alpa' ? (
                      <span className="text-rose-600">Terdapat Alpa ({row.a}x)</span>
                    ) : row.tier === 'sering_izin_sakit' ? (
                      <span className="text-amber-700">Sering Izin / Sakit</span>
                    ) : (
                      <span className="text-slate-500 font-normal">Tidak Hadir Sesekali</span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectClass(row.classRoom.id);
                        onNavigateTab('jurnal', row.classRoom.id, activeSubject);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-md"
                    >
                      <span>Buka Absensi</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
    </>
  );
}
