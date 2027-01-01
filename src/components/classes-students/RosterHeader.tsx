import { UserPlus } from 'lucide-react';
import type { ClassRoom, Student } from '../../types/pai';

interface RosterHeaderProps {
  activeClass: ClassRoom;
  classStudents: Student[];
  handleOpenAddStudents: () => void;
}

export function RosterHeader({
  activeClass,
  classStudents,
  handleOpenAddStudents,
}: RosterHeaderProps) {
  return (
    <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h3 className="text-base font-semibold text-slate-900">
          Daftar Siswa Kelas {activeClass.name}
        </h3>
        <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
          {classStudents.length} siswa · Tahun Ajaran {activeClass.academicYear}
        </p>
      </div>
      <button
        type="button"
        onClick={handleOpenAddStudents}
        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
      >
        <UserPlus className="w-3.5 h-3.5" />
        <span>Tambah Data Siswa</span>
      </button>
    </div>
  );
}
