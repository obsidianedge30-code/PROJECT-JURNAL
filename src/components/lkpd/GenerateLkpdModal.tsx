import { Loader2, Search, Sparkles, X } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import { getSubjectTheme } from '../../lib/subjectTheme';
import type { CurriculumItem, LkpdWorksheet } from '../../types/pai';

interface GenerateLkpdModalProps {
  filteredCurriculumChoices: CurriculumItem[];
  generatingForId: string | null;
  handleGenerateFromCurriculum: (curr: CurriculumItem) => void;
  lkpds: LkpdWorksheet[];
  pickerSearch: string;
  setPickerSearch: Dispatch<SetStateAction<string>>;
  setShowPickerModal: Dispatch<SetStateAction<boolean>>;
  subjects: string[];
}

export function GenerateLkpdModal({
  filteredCurriculumChoices,
  generatingForId,
  handleGenerateFromCurriculum,
  lkpds,
  pickerSearch,
  setPickerSearch,
  setShowPickerModal,
  subjects,
}: GenerateLkpdModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 no-print">
      <div className="bg-white rounded-xl border border-slate-200 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Susun LKPD Otomatis dari Materi, KD &amp; IPK
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih salah satu bab/materi di bawah ini untuk langsung menyusun soal &amp; lembar kerja siswa.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPickerModal(false)}
            className="p-1.5 text-slate-500 hover:text-slate-900"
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
              placeholder="Cari judul materi, kode KD, atau kelas..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="overflow-y-auto divide-y divide-slate-100 flex-1">
          {filteredCurriculumChoices.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Belum ada data di Materi, KD &amp; IPK. Silakan unggah buku ajar atau tambahkan materi terlebih dahulu.
            </div>
          ) : (
            filteredCurriculumChoices.map((curr) => {
              const theme = getSubjectTheme(curr.subject, subjects);
              const alreadyExists = lkpds.some(
                (l) => l.curriculumItemId === curr.id || l.topicTitle === curr.topicTitle
              );
              const isBusy = generatingForId === curr.id;
              return (
                <div
                  key={curr.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className={`inline-flex items-center gap-1.5 font-semibold ${theme.subTextAccent}`}>
                        <span className={`w-2 h-2 rounded-xs shrink-0 ${theme.swatchBg}`} />
                        <span>{curr.subject}</span>
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-700 font-medium">
                        Kelas {curr.gradeLevel} · {curr.semester}
                      </span>
                      {curr.kdCode && (
                        <>
                          <span className="text-slate-400">·</span>
                          <span className="font-mono text-slate-700">{curr.kdCode}</span>
                        </>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{curr.topicTitle}</p>
                    {alreadyExists && (
                      <p className="text-[11px] text-emerald-700">
                        Sudah memiliki LKPD (klik untuk menyusun versi baru)
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={generatingForId !== null}
                    onClick={() => void handleGenerateFromCurriculum(curr)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${theme.solidButton}`}
                  >
                    {isBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>{isBusy ? 'Menyusun...' : 'Buat LKPD'}</span>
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
