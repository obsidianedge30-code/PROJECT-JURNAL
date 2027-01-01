import { GraduationCap } from 'lucide-react';
import type { ClassAnalyticsItem } from './analyticsTypes';

interface ClassScoreCardProps {
  kktp: number;
  selectedClassData: ClassAnalyticsItem;
}

export function ClassScoreCard({
  kktp,
  selectedClassData,
}: ClassScoreCardProps) {
  return (
  <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
      <div className="flex items-center gap-2">
        <GraduationCap className="w-4 h-4 text-amber-700" />
        <h4 className="text-sm font-bold text-slate-900">Ketuntasan KKTP ({kktp})</h4>
      </div>
      <span className="text-xs font-mono font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded">
        {selectedClassData.classAverageScore !== null ? `Rata: ${selectedClassData.classAverageScore}` : 'Belum Dinilai'}
      </span>
    </div>

    <div className="flex items-center justify-between text-xs bg-slate-50 p-2.5 rounded-lg">
      <div>
        <span className="text-slate-500 block text-[11px]">Siswa Tuntas KKTP:</span>
        <span className="font-bold text-emerald-800 text-sm">{selectedClassData.masteredStudents.length} siswa</span>
      </div>
      <div className="text-right">
        <span className="text-slate-500 block text-[11px]">Siswa Butuh Remedial:</span>
        <span className="font-bold text-rose-800 text-sm">{selectedClassData.remedialStudents.length} siswa</span>
      </div>
    </div>

    <div>
      <span className="text-xs font-semibold text-slate-800 block mb-1">
        Daftar Siswa Perlu Remedial (&lt; {kktp}):
      </span>
      {selectedClassData.remedialStudents.length === 0 ? (
        <p className="text-xs text-slate-400 italic">
          {selectedClassData.studentsWithGrades > 0
            ? 'Semua siswa yang dinilai telah mencapai batas KKTP.'
            : 'Belum ada data nilai asesmen yang dimasukkan.'}
        </p>
      ) : (
        <div className="max-h-28 overflow-y-auto divide-y divide-slate-100 text-xs">
          {selectedClassData.remedialStudents.map((rem, i) => (
            <div key={i} className="py-1 flex items-center justify-between">
              <span className="font-medium text-slate-800 truncate">{rem.student.name}</span>
              <span className="font-mono font-bold text-[11px] text-rose-700">
                {rem.avg}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  </div>
  );
}
