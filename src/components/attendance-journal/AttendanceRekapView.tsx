import { Download } from 'lucide-react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import type { AttendanceSession, ClassRoom, Student } from '../../types/pai';

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function monthLabel(ym: string): string {
  const [y, m] = ym.split('-');
  const name = MONTH_NAMES[(Number(m) || 1) - 1];
  return name ? `${name} ${y}` : ym;
}

interface RekapProps {
  activeClass: ClassRoom;
  activeSubject: string;
  classSessions: AttendanceSession[];
  handleExportRekapCsv: () => void;
  loadingRekap: boolean;
  onSelectRekapMonth: (month: string) => void;
  rekapMonth: string;
  rekapMonths: string[];
  rekapRows: { idx: number; student: Student; h: number; s: number; i: number; a: number; total: number; pct: number }[];
  subjectTheme: SubjectTheme;
}

export function AttendanceRekapView({
  activeClass,
  activeSubject,
  classSessions,
  handleExportRekapCsv,
  loadingRekap,
  onSelectRekapMonth,
  rekapMonth,
  rekapMonths,
  rekapRows,
  subjectTheme,
}: RekapProps) {
  return (
    <div className={`bg-white border rounded-xl overflow-hidden ${subjectTheme.borderTint}`}>
      <div
        className={`p-5 border-b flex flex-wrap items-center justify-between gap-4 ${subjectTheme.surfaceTint} ${subjectTheme.headerBorderTint}`}
      >
        <div>
          <h3 className={`text-base font-semibold ${subjectTheme.textAccent}`}>
            Rekap Kehadiran Kelas {activeClass.name} · {activeSubject}
          </h3>
          <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
            Berdasarkan {classSessions.length} pertemuan tercatat
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={rekapMonth}
            onChange={(e) => onSelectRekapMonth(e.target.value)}
            aria-label="Filter bulan rekap"
            className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-700"
          >
            <option value="ALL">Semua Bulan</option>
            {rekapMonths.map((month) => (
              <option key={month} value={month}>
                {monthLabel(month)}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleExportRekapCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh CSV Rekap</span>
          </button>
        </div>
      </div>

      {loadingRekap ? (
        <div className="p-8 text-center text-sm text-slate-500">Memuat rekap absensi...</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                <th className="py-3 px-4 w-12 text-right">No</th>
                <th className="py-3 px-4">Nama Siswa</th>
                <th className="py-3 px-4 text-right tabular-nums">Hadir</th>
                <th className="py-3 px-4 text-right tabular-nums">Sakit</th>
                <th className="py-3 px-4 text-right tabular-nums">Izin</th>
                <th className="py-3 px-4 text-right tabular-nums">Alpa</th>
                <th className="py-3 px-4 text-right tabular-nums">Kehadiran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {rekapRows.map((row) => (
                <tr key={row.student.id} className="hover:bg-slate-50/80">
                  <td className="py-2.5 px-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                    {row.idx}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-900">{row.student.name}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700">
                    {row.h}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-amber-700">
                    {row.s}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-sky-700">
                    {row.i}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-rose-700">
                    {row.a}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                    {row.total > 0 ? `${row.pct}%` : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
