import { Plus, Users } from 'lucide-react';

interface ClassesEmptyStateProps {
  openNewClass: () => void;
}

export function ClassesEmptyState({
  openNewClass,
}: ClassesEmptyStateProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
      <Users className="w-10 h-10 text-slate-300 mx-auto" />
      <h3 className="text-base font-semibold text-slate-900">Belum Ada Kelas Terdaftar</h3>
      <p className="text-sm text-slate-500 max-w-md mx-auto">
        Tambahkan kelas pertama Anda (misalnya VII-A atau VIII-B) agar bisa menyusun jadwal, mengabsen, dan mengisi nilai siswa.
      </p>
      <button
        type="button"
        onClick={openNewClass}
        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
      >
        <Plus className="w-4 h-4" />
        <span>Buat Kelas Pertama</span>
      </button>
    </div>
  );
}
