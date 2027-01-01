import type { Dispatch, SetStateAction } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { formatIndonesianDate } from '../../lib/validation';
import type { ClassRoom, ExamGradingRecord } from '../../types/pai';

interface ExamGraderHistoryProps {
  classes: ClassRoom[];
  deletingId: string | null;
  examGradings: ExamGradingRecord[];
  filteredHistory: ExamGradingRecord[];
  handleDeleteHistory: (id: string) => void;
  handleExportHistoryCsv: () => void;
  handleLoadHistoryRecord: (rec: ExamGradingRecord) => void;
  historyClassFilter: string;
  historySearch: string;
  setHistoryClassFilter: Dispatch<SetStateAction<string>>;
  setHistorySearch: Dispatch<SetStateAction<string>>;
}

export function ExamGraderHistory({
  classes,
  deletingId,
  examGradings,
  filteredHistory,
  handleDeleteHistory,
  handleExportHistoryCsv,
  handleLoadHistoryRecord,
  historyClassFilter,
  historySearch,
  setHistoryClassFilter,
  setHistorySearch,
}: ExamGraderHistoryProps) {
  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
      <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Riwayat Pemeriksaan Ulangan</h3>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {examGradings.length} lembar ulangan tersimpan
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={historySearch}
            onChange={(e) => setHistorySearch(e.target.value)}
            placeholder="Cari siswa atau judul ulangan..."
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white w-48"
          />
          <select
            value={historyClassFilter}
            onChange={(e) => setHistoryClassFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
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
            disabled={filteredHistory.length === 0}
            onClick={handleExportHistoryCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh CSV</span>
          </button>
        </div>
      </div>

      {filteredHistory.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-500">
          Belum ada hasil pemeriksaan ulangan yang tersimpan.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100/70 text-slate-600 font-semibold">
                <th className="py-2.5 px-4">Tanggal</th>
                <th className="py-2.5 px-4">Siswa</th>
                <th className="py-2.5 px-4">Kelas</th>
                <th className="py-2.5 px-4">Ulangan &amp; Mapel</th>
                <th className="py-2.5 px-3 text-center">Benar / Soal</th>
                <th className="py-2.5 px-3 text-center">Nilai</th>
                <th className="py-2.5 px-4">Ketuntasan</th>
                <th className="py-2.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredHistory.map((rec) => (
                <tr key={rec.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 font-mono text-slate-600 whitespace-nowrap">
                    {formatIndonesianDate(rec.date)}
                  </td>
                  <td className="py-2.5 px-4 font-semibold text-slate-900">{rec.studentName}</td>
                  <td className="py-2.5 px-4 text-slate-700">{rec.className || '-'}</td>
                  <td className="py-2.5 px-4">
                    <div className="font-medium text-slate-900">{rec.examTitle}</div>
                    <div className="text-[11px] text-slate-500">{rec.subject}</div>
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono tabular-nums text-slate-700">
                    {rec.correctCount} / {rec.totalQuestions}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono tabular-nums font-bold text-slate-900">
                    {rec.score}
                  </td>
                  <td className="py-2.5 px-4">
                    <span
                      className={`font-semibold ${
                        rec.passedKkm ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {rec.passedKkm ? `Tuntas (KKM ${rec.kkm})` : `Remedial (< ${rec.kkm})`}
                    </span>
                    {rec.savedAssessmentId && (
                      <span className="block text-[10px] text-slate-500">Masuk Daftar Nilai</span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleLoadHistoryRecord(rec)}
                      className="px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-md"
                    >
                      Buka
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === rec.id}
                      onClick={() => handleDeleteHistory(rec.id)}
                      aria-label={`Hapus hasil ${rec.studentName}`}
                      className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-40 align-middle"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
