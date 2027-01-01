import { BookOpen } from 'lucide-react';
import { formatIndonesianDate } from '../../lib/validation';
import type { ClassAnalyticsItem } from './analyticsTypes';

interface ClassProgressCardProps {
  selectedClassData: ClassAnalyticsItem;
}

export function ClassProgressCard({
  selectedClassData,
}: ClassProgressCardProps) {
  return (
  <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
      <div className="flex items-center gap-2">
        <BookOpen className="w-4 h-4 text-emerald-700" />
        <h4 className="text-sm font-bold text-slate-900">Progres Pembelajaran</h4>
      </div>
      <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
        Pertemuan ke-{selectedClassData.meetingCount}
      </span>
    </div>

    <div className="space-y-3 text-xs">
      <div>
        <span className="text-slate-400 block text-[11px] mb-0.5">Materi Terakhir yang Diajarkan:</span>
        <p className="font-semibold text-slate-900 text-sm leading-snug">
          {selectedClassData.latestTopic}
        </p>
      </div>
      <div>
        <span className="text-slate-400 block text-[11px] mb-0.5">Rencana Materi Selanjutnya:</span>
        <p className="font-semibold text-emerald-800 text-sm leading-snug">
          {selectedClassData.nextPlannedTopic !== '-' ? selectedClassData.nextPlannedTopic : 'Belum dijadwalkan'}
        </p>
      </div>
      <div>
        <span className="text-slate-400 block text-[11px] mb-0.5">Waktu Pertemuan Terakhir:</span>
        <p className="font-mono text-slate-700">
          {selectedClassData.lastDate !== '-' ? formatIndonesianDate(selectedClassData.lastDate) : '-'}
        </p>
      </div>
    </div>
  </div>
  );
}
