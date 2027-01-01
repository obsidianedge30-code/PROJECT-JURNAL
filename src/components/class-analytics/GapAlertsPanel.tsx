import { AlertCircle, AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { ParallelGap } from './analyticsTypes';
import type { WorkspaceTab } from '../../types/pai';

interface GapAlertsPanelProps {
  activeSubject: string;
  onNavigateTab: (tab: WorkspaceTab, classId?: string, subject?: string) => void;
  onSelectClass: (classId: string) => void;
  parallelGaps: ParallelGap[];
}

export function GapAlertsPanel({
  activeSubject,
  onNavigateTab,
  onSelectClass,
  parallelGaps,
}: GapAlertsPanelProps) {
  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
      <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <h3 className="text-sm font-bold text-slate-900">
            Pusat Peringatan &amp; Kesenjangan Materi Antar-Kelas Paralel
          </h3>
        </div>
        <span className="text-xs text-slate-500 font-medium">
          Membandingkan kelas sejenjang (Kelas 7, 8, 9)
        </span>
      </div>

      <div className="p-5">
        {parallelGaps.length === 0 ? (
          <div className="flex items-start gap-3.5 p-4 bg-emerald-50/80 border border-emerald-200 rounded-lg text-emerald-900">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold">Progres Selaras! Tidak ada kelas yang tertinggal jauh.</p>
              <p className="text-xs text-emerald-800 mt-0.5 leading-relaxed">
                Semua kelas paralel pada jenjang yang sama memiliki kecepatan penyampaian materi yang setara (selisih ≤ 1 pertemuan). Pembelajaran {activeSubject} berjalan seimbang di seluruh kelas.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-slate-600 mb-2">
              Terdeteksi perbedaan kecepatan materi antar-kelas paralel pada mata pelajaran <strong>{activeSubject}</strong>. Harap lakukan penyesuaian agar tidak terjadi kesenjangan saat penilaian akhir:
            </p>
            {parallelGaps.map((gapItem, idx) => {
              const isKritis = gapItem.severity === 'kritis';
              return (
                <div
                  key={idx}
                  className={`p-4 border rounded-xl transition-all ${
                    isKritis
                      ? 'bg-rose-50/90 border-rose-300 text-rose-950'
                      : 'bg-amber-50/90 border-amber-300 text-amber-950'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-black/10">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 text-[11px] font-bold uppercase rounded ${
                        isKritis ? 'bg-rose-600 text-white' : 'bg-amber-600 text-white'
                      }`}>
                        {isKritis ? '⚠️ Peringatan Kritis' : '⚡ Perhatian'}
                      </span>
                      <h4 className="text-sm font-bold">
                        Kelas {gapItem.laggingClass} Tertinggal {gapItem.gap} Pertemuan dari Kelas {gapItem.leaderClass}
                      </h4>
                    </div>
                    <span className="text-xs font-mono font-medium opacity-80">
                      Jenjang: Kelas {gapItem.gradeLevel}
                    </span>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3 py-3 text-xs leading-relaxed">
                    <div className="bg-white/80 p-3 rounded-lg border border-black/5 space-y-1">
                      <div className="font-semibold text-emerald-800 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Kelas Terdepan: {gapItem.leaderClass} (Pertemuan ke-{gapItem.leaderMeetings})</span>
                      </div>
                      <p className="text-slate-700">
                        <strong>Materi Saat Ini:</strong> {gapItem.leaderTopic || 'Belum diisi'}
                      </p>
                    </div>

                    <div className="bg-white/80 p-3 rounded-lg border border-black/5 space-y-1">
                      <div className={`font-semibold flex items-center gap-1.5 ${isKritis ? 'text-rose-800' : 'text-amber-800'}`}>
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>Kelas Tertinggal: {gapItem.laggingClass} (Pertemuan ke-{gapItem.laggingMeetings})</span>
                      </div>
                      <p className="text-slate-700">
                        <strong>Materi Saat Ini:</strong> {gapItem.laggingTopic || 'Belum diisi'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs">
                    <p className="italic text-slate-700">
                      💡 <strong>Saran Solutif:</strong> {gapItem.recommendation}
                    </p>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectClass(gapItem.laggingClassId);
                          onNavigateTab('jurnal', gapItem.laggingClassId, activeSubject);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 transition-colors shadow-2xs whitespace-nowrap"
                      >
                        <span>Buka Absensi &amp; Jurnal {gapItem.laggingClass}</span>
                        <ArrowRight className="w-3 h-3 text-white/80" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
