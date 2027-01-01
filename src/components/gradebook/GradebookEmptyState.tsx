import { GraduationCap } from 'lucide-react';
import type { ClassRoom } from '../../types/pai';

interface GradebookEmptyStateProps {
  activeClass: ClassRoom | null;
}

export function GradebookEmptyState({
  activeClass,
}: GradebookEmptyStateProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
      <GraduationCap className="w-9 h-9 text-slate-300 mx-auto" />
      <p className="text-sm font-medium text-slate-700">
        {!activeClass
          ? 'Belum ada kelas terdaftar.'
          : `Kelas ${activeClass.name} belum memiliki daftar siswa.`}
      </p>
      <p className="text-xs text-slate-500">
        Tambahkan kelas dan siswa di menu Kelas &amp; Siswa untuk mulai mengisi daftar nilai.
      </p>
    </div>
  );
}
