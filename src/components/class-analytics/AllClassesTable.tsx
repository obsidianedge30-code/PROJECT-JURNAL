import type { Dispatch, SetStateAction } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, ChevronRight } from 'lucide-react';
import { formatIndonesianDate } from '../../lib/validation';
import type { ClassAnalyticsItem, ClassGapStatus } from './analyticsTypes';

interface AllClassesTableProps {
  activeSubject: string;
  classAnalyticsList: ClassAnalyticsItem[];
  classGapStatusMap: Map<string, ClassGapStatus>;
  setActiveClassId: Dispatch<SetStateAction<string>>;
  setViewScope: Dispatch<SetStateAction<'semua' | 'perkelas'>>;
}

export function AllClassesTable({
  activeSubject,
  classAnalyticsList,
  classGapStatusMap,
  setActiveClassId,
  setViewScope,
}: AllClassesTableProps) {
  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
      <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Tabel Komparasi Progres &amp; Capaian Seluruh Kelas ({activeSubject})
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Setiap baris merangkum kecepatan materi, presensi, capaian nilai, dan status kesenjangan.
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-100/70 text-slate-600 font-semibold">
              <th className="py-3 px-4 w-12 text-center">No</th>
              <th className="py-3 px-4">Kelas &amp; Jenjang</th>
              <th className="py-3 px-4 text-center">Siswa</th>
              <th className="py-3 px-4">Progres Sesi</th>
              <th className="py-3 px-4">Materi Terakhir</th>
              <th className="py-3 px-4">Rencana Materi Selanjutnya</th>
              <th className="py-3 px-4 text-center">Presensi (%)</th>
              <th className="py-3 px-4 text-center">Rata-rata Nilai</th>
              <th className="py-3 px-4">Status &amp; Peringatan Kesenjangan</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {classAnalyticsList.map((item, idx) => {
              const gapInfo = classGapStatusMap.get(item.classRoom.id);
              return (
                <tr key={item.classRoom.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 text-center font-mono text-slate-400">{idx + 1}</td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-900 text-sm">{item.classRoom.name}</div>
                    <span className="text-[11px] text-slate-500 font-medium">
                      Kelas {item.classRoom.gradeLevel} · {item.classRoom.homeroomTeacher || 'Wali kelas -'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center font-mono tabular-nums font-semibold text-slate-800">
                    {item.studentsCount}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-800">
                      Pertemuan ke-{item.meetingCount}
                    </div>
                    <span className="text-[11px] text-slate-500">
                      Tgl: {item.lastDate !== '-' ? formatIndonesianDate(item.lastDate) : '-'}
                    </span>
                  </td>
                  <td className="py-3 px-4 max-w-xs">
                    <p className="font-medium text-slate-900 truncate" title={item.latestTopic}>
                      {item.latestTopic}
                    </p>
                  </td>
                  <td className="py-3 px-4 max-w-xs">
                    <p className="text-slate-600 truncate" title={item.nextPlannedTopic}>
                      {item.nextPlannedTopic !== '-' ? item.nextPlannedTopic : <span className="text-slate-400 italic">Belum direncanakan</span>}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-flex px-2 py-0.5 rounded font-mono font-semibold text-xs tabular-nums ${
                      item.attendancePct >= 90
                        ? 'bg-emerald-100 text-emerald-800'
                        : item.attendancePct >= 80
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}>
                      {item.attendancePct}%
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    {item.classAverageScore !== null ? (
                      <div className="font-mono font-semibold tabular-nums text-slate-900">
                        {item.classAverageScore}
                        <span className="block text-[10px] font-normal text-slate-500">
                          {item.masteryPct}% tuntas
                        </span>
                      </div>
                    ) : (
                      <span className="text-slate-400 italic">Belum dinilai</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {gapInfo?.status === 'kritis' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-md bg-rose-100 text-rose-800 border border-rose-300">
                        <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        <span>Tertinggal Jauh (-{gapInfo.gap} Pertemuan)</span>
                      </span>
                    ) : gapInfo?.status === 'waspada' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-amber-100 text-amber-800 border border-amber-300">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>Waspada (-{gapInfo.gap} Pertemuan)</span>
                      </span>
                    ) : gapInfo?.status === 'leader' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-emerald-100 text-emerald-800 border border-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Terdepan / Memimpin</span>
                      </span>
                    ) : gapInfo?.status === 'selaras' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                        <CheckCircle2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span>Selaras (Beda {gapInfo.gap})</span>
                      </span>
                    ) : (
                      <span className="inline-flex px-2 py-1 text-[11px] text-slate-400 italic">
                        Belum Ada Sesi
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveClassId(item.classRoom.id);
                        setViewScope('perkelas');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                    >
                      <span>Rincian</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
