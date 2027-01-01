import { Users } from 'lucide-react';
import type { ClassAnalyticsItem } from './analyticsTypes';

interface ClassPresenceCardProps {
  selectedClassData: ClassAnalyticsItem;
}

export function ClassPresenceCard({
  selectedClassData,
}: ClassPresenceCardProps) {
  return (
  <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
      <div className="flex items-center gap-2">
        <Users className="w-4 h-4 text-sky-700" />
        <h4 className="text-sm font-bold text-slate-900">Rangkuman Presensi Siswa</h4>
      </div>
      <span className="text-xs font-mono font-bold text-sky-800 bg-sky-50 px-2 py-0.5 rounded">
        {selectedClassData.attendancePct}% Hadir
      </span>
    </div>

    <div className="grid grid-cols-4 gap-2 text-center text-xs py-1">
      <div className="p-2 bg-slate-50 rounded">
        <span className="text-[10px] text-slate-400 block">Hadir</span>
        <span className="font-bold text-emerald-700 text-sm">{selectedClassData.totalPresent}</span>
      </div>
      <div className="p-2 bg-slate-50 rounded">
        <span className="text-[10px] text-slate-400 block">Sakit</span>
        <span className="font-bold text-amber-700 text-sm">{selectedClassData.totalSick}</span>
      </div>
      <div className="p-2 bg-slate-50 rounded">
        <span className="text-[10px] text-slate-400 block">Izin</span>
        <span className="font-bold text-blue-700 text-sm">{selectedClassData.totalPermit}</span>
      </div>
      <div className="p-2 bg-slate-50 rounded">
        <span className="text-[10px] text-slate-400 block">Alpa</span>
        <span className="font-bold text-rose-700 text-sm">{selectedClassData.totalAbsent}</span>
      </div>
    </div>

    <div>
      <span className="text-xs font-semibold text-slate-800 block mb-1">
        Siswa Sering Tidak Masuk / Perlu Pantauan ({selectedClassData.studentAttendanceRisk.length}):
      </span>
      {selectedClassData.studentAttendanceRisk.length === 0 ? (
        <p className="text-xs text-slate-400 italic">
          Tidak ada siswa dengan alpa atau izin/sakit berlebih pada kelas ini.
        </p>
      ) : (
        <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 text-xs">
          {selectedClassData.studentAttendanceRisk.map((r) => (
            <div key={r.student.id} className="py-1.5 flex items-center justify-between gap-2">
              <span className="font-medium text-slate-800 truncate">{r.student.name}</span>
              <span className="font-mono text-[11px] tabular-nums shrink-0 text-slate-700">
                {r.a > 0 && <strong className="text-rose-700 mr-1.5">{r.a}A</strong>}
                {r.i > 0 && <span className="text-sky-700 mr-1.5">{r.i}I</span>}
                {r.s > 0 && <span className="text-amber-700 mr-1.5">{r.s}S</span>}
                <span className="text-slate-400">({r.pct}%)</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  </div>
  );
}
