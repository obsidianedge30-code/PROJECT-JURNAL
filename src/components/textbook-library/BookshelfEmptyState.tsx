import { Library } from 'lucide-react';
import type { Textbook } from '../../types/pai';

interface BookshelfEmptyStateProps {
  textbooks: Textbook[];
}

export function BookshelfEmptyState({ textbooks }: BookshelfEmptyStateProps) {
  return (
  <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
    <Library className="w-8 h-8 text-slate-300 mx-auto" />
    <div className="space-y-1">
      <p className="text-sm font-semibold text-slate-800">
        {textbooks.length === 0
          ? 'Belum ada Buku atau Bahan Ajar yang diunggah'
          : 'Tidak ada bahan ajar yang cocok dengan filter'}
      </p>
      <p className="text-xs text-slate-500 max-w-md mx-auto">
        {textbooks.length === 0
          ? 'Unggah file PDF, Word, PowerPoint, Excel, atau foto halaman buku paket PAI & Pendidikan Al-Qur’an di atas agar semua bab otomatis masuk ke daftar materi dan bisa langsung dibaca dari aplikasi.'
          : 'Coba pilih filter mapel atau kelas lain untuk melihat buku yang sudah tersimpan.'}
      </p>
    </div>
  </div>
  );
}
