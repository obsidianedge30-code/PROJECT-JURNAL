import { Plus } from 'lucide-react';

interface ClassesHeaderProps {
  openNewClass: () => void;
}

export function ClassesHeader({
  openNewClass,
}: ClassesHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Daftar Kelas &amp; Siswa</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Langkah 1: Tambahkan kelas SMP yang Anda ajar lalu masukkan daftar nama siswa.
        </p>
      </div>
      <button
        type="button"
        onClick={openNewClass}
        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
      >
        <Plus className="w-4 h-4" />
        <span>Tambah Kelas</span>
      </button>
    </div>
  );
}
