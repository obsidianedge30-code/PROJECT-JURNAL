import { BookOpen, ClipboardList, Sparkles } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { CurriculumItem, LkpdWorksheet } from '../../types/pai';

interface LkpdEmptyStateProps {
  curriculumItems: CurriculumItem[];
  lkpds: LkpdWorksheet[];
  onNavigateToBooks: () => void;
  setShowPickerModal: Dispatch<SetStateAction<boolean>>;
}

export function LkpdEmptyState({
  curriculumItems,
  lkpds,
  onNavigateToBooks,
  setShowPickerModal,
}: LkpdEmptyStateProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3 no-print">
      <ClipboardList className="w-8 h-8 text-slate-300 mx-auto" />
      <div className="space-y-1">
        <p className="text-sm font-semibold text-slate-800">
          {lkpds.length === 0
            ? 'Belum ada LKPD Siswa yang tersimpan'
            : 'Tidak ada LKPD yang sesuai dengan filter'}
        </p>
        <p className="text-xs text-slate-500 max-w-lg mx-auto">
          {lkpds.length === 0
            ? 'Unggah buku ajar di menu "Buku & Bahan Ajar" agar seluruh LKPD per bab dibuat otomatis, atau klik "Buat LKPD dari Materi/KD" di atas.'
            : 'Coba ubah filter mata pelajaran, kelas, semester, atau sumber buku ajar.'}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={onNavigateToBooks}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Unggah Buku Ajar</span>
        </button>
        {curriculumItems.length > 0 && (
          <button
            type="button"
            onClick={() => setShowPickerModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Susun dari Materi, KD &amp; IPK</span>
          </button>
        )}
      </div>
    </div>
  );
}
