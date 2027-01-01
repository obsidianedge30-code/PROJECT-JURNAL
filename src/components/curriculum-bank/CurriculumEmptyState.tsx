import { BookMarked, Database, Plus } from 'lucide-react';
import type { CurriculumItem } from '../../types/pai';

interface CurriculumEmptyStateProps {
  curriculumItems: CurriculumItem[];
  handleSeedExamples: () => void;
  openNewForm: () => void;
  seeding: boolean;
}

export function CurriculumEmptyState({
  curriculumItems,
  handleSeedExamples,
  openNewForm,
  seeding,
}: CurriculumEmptyStateProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
      <BookMarked className="w-8 h-8 text-slate-300 mx-auto" />
      <div className="space-y-1">
        <p className="text-sm font-semibold text-slate-800">
          {curriculumItems.length === 0
            ? 'Belum ada data Materi, KD & IPK yang tersimpan'
            : 'Tidak ada data yang cocok dengan filter pencarian'}
        </p>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          {curriculumItems.length === 0
            ? 'Klik "Tambah Materi, KD & IPK" untuk menulis sendiri, atau klik "Muat Contoh KD & IPK" untuk melihat format siap pakai.'
            : 'Coba ubah filter mata pelajaran, jenjang kelas, semester, atau kata kunci pencarian.'}
        </p>
      </div>
      {curriculumItems.length === 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Manual</span>
          </button>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedExamples}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <Database className="w-3.5 h-3.5" />
            <span>{seeding ? 'Memuat...' : 'Muat Contoh KD & IPK'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
