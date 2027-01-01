import { AlertCircle, AlertTriangle, CheckCircle2, Clock, GraduationCap, Users } from 'lucide-react';
import type { GlobalMetrics, ParallelGap } from './analyticsTypes';

interface MetricCardsProps {
  globalMetrics: GlobalMetrics;
  kktp: number;
  parallelGaps: ParallelGap[];
}

export function MetricCards({
  globalMetrics,
  kktp,
  parallelGaps,
}: MetricCardsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
        <div className="flex items-center justify-between text-slate-500 mb-1">
          <span className="text-xs font-medium">Total Pertemuan Dicatat</span>
          <Clock className="w-4 h-4 text-emerald-600" />
        </div>
        <p className="text-2xl font-bold text-slate-900 tabular-nums">
          {globalMetrics.totalSessionsAll} <span className="text-xs font-normal text-slate-500">sesi</span>
        </p>
        <p className="text-[11px] text-slate-500 mt-0.5">Dari {globalMetrics.totalClasses} kelas terdaftar</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
        <div className="flex items-center justify-between text-slate-500 mb-1">
          <span className="text-xs font-medium">Rata-rata Presensi</span>
          <Users className="w-4 h-4 text-sky-600" />
        </div>
        <p className="text-2xl font-bold text-slate-900 tabular-nums">
          {globalMetrics.avgAttendance}%
        </p>
        <p className="text-[11px] text-slate-500 mt-0.5">
          {globalMetrics.totalAtRiskStudents > 0
            ? `${globalMetrics.totalAtRiskStudents} siswa perlu perhatian khusus`
            : 'Kehadiran seluruh kelas stabil'}
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
        <div className="flex items-center justify-between text-slate-500 mb-1">
          <span className="text-xs font-medium">Rata-rata Nilai (KKTP {kktp})</span>
          <GraduationCap className="w-4 h-4 text-amber-600" />
        </div>
        <p className="text-2xl font-bold text-slate-900 tabular-nums">
          {globalMetrics.avgScore !== null ? globalMetrics.avgScore : '-'}
        </p>
        <p className="text-[11px] text-slate-500 mt-0.5">
          {globalMetrics.totalRemedialCount > 0
            ? `${globalMetrics.totalRemedialCount} siswa di bawah KKTP`
            : 'Semua siswa dengan nilai tuntas'}
        </p>
      </div>

      <div className={`border rounded-xl p-4 shadow-xs ${
        globalMetrics.criticalGapsCount > 0
          ? 'bg-rose-50 border-rose-300'
          : globalMetrics.warningGapsCount > 0
          ? 'bg-amber-50 border-amber-300'
          : 'bg-emerald-50 border-emerald-300'
      }`}>
        <div className="flex items-center justify-between text-slate-700 mb-1">
          <span className="text-xs font-medium">Status Kesenjangan Materi</span>
          {globalMetrics.criticalGapsCount > 0 ? (
            <AlertCircle className="w-4 h-4 text-rose-600" />
          ) : globalMetrics.warningGapsCount > 0 ? (
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          )}
        </div>
        <p className={`text-xl font-bold tabular-nums ${
          globalMetrics.criticalGapsCount > 0
            ? 'text-rose-900'
            : globalMetrics.warningGapsCount > 0
            ? 'text-amber-900'
            : 'text-emerald-900'
        }`}>
          {globalMetrics.criticalGapsCount > 0
            ? `${globalMetrics.criticalGapsCount} Kelas Tertinggal`
            : globalMetrics.warningGapsCount > 0
            ? `${globalMetrics.warningGapsCount} Kelas Waspada`
            : 'Semua Kelas Selaras'}
        </p>
        <p className="text-[11px] text-slate-600 mt-0.5">
          {parallelGaps.length > 0 ? 'Perlu penyesuaian alokasi jadwal' : 'Jadwal & materi berjalan seimbang'}
        </p>
      </div>
    </div>
  );
}
