import { ClipboardList, ExternalLink, Layers } from 'lucide-react';

interface TextbookHeaderProps {
  onNavigateToLkpd: (options?: { bookId?: string; lkpdId?: string }) => void;
  onNavigateToMateri: () => void;
  onNavigateToModul: (options?: { bookId?: string; modulId?: string }) => void;
}

export function TextbookHeader({
  onNavigateToLkpd,
  onNavigateToMateri,
  onNavigateToModul,
}: TextbookHeaderProps) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Perpustakaan Buku &amp; Bahan Ajar</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Unggah buku PDF, Word, PowerPoint, Excel, foto scan, atau file teks. Sistem membaca seluruh bab ke Bank Materi, menyusun LKPD, serta membuat Modul Ajar lengkap siap unduh per bab.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
        <button
          type="button"
          onClick={() => onNavigateToModul()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-800 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap"
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Buka Ruang Modul Ajar</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigateToLkpd()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
        >
          <ClipboardList className="w-3.5 h-3.5" />
          <span>Lihat Semua LKPD</span>
        </button>
        <button
          type="button"
          onClick={onNavigateToMateri}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Lihat di Materi, KD &amp; IPK</span>
        </button>
      </div>
    </div>
  );
}
