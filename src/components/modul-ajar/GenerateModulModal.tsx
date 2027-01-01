import type { Dispatch, SetStateAction } from 'react';
import { Loader2, Search, Sparkles, X } from 'lucide-react';
import type { CurriculumItem, Textbook } from '../../types/pai';

interface GenerateModulModalProps {
  filteredPickerChapters: CurriculumItem[];
  generatingForId: string | null;
  handleGenerateFromCurriculum: (item: CurriculumItem) => void;
  pickerSearch: string;
  setPickerSearch: Dispatch<SetStateAction<string>>;
  setShowPickerModal: Dispatch<SetStateAction<boolean>>;
  textbookById: Map<string, Textbook>;
}

export function GenerateModulModal({
  filteredPickerChapters,
  generatingForId,
  handleGenerateFromCurriculum,
  pickerSearch,
  setPickerSearch,
  setShowPickerModal,
  textbookById,
}: GenerateModulModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Susun Modul Ajar Otomatis dari Materi / Buku
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih salah satu bab di Bank Materi untuk langsung dibuatkan Modul Ajar lengkap.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPickerModal(false)}
            className="p-1.5 text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 border-b border-slate-100">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={pickerSearch}
              onChange={(e) => setPickerSearch(e.target.value)}
              placeholder="Cari kode bab atau judul materi..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {filteredPickerChapters.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Belum ada materi yang cocok. Silakan unggah buku ajar atau tambahkan bab di menu Materi, KD &amp; IPK.
            </div>
          ) : (
            filteredPickerChapters.map((item) => {
              const book = item.bookId ? textbookById.get(item.bookId) : undefined;
              const isLoading = generatingForId === item.id;
              return (
                <div
                  key={item.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-[11px] font-semibold text-slate-500">
                      {item.subject} · Kelas {item.gradeLevel} · {item.kdCode || 'Bab'}
                      {book ? ` · ${book.title}` : ''}
                    </p>
                    <p className="text-xs font-bold text-slate-900">{item.topicTitle}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!!generatingForId}
                    onClick={() => void handleGenerateFromCurriculum(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg shrink-0 disabled:opacity-50"
                  >
                    {isLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>{isLoading ? 'Menyusun...' : 'Buat Modul'}</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
