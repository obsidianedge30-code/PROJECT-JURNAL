import { BookOpen, Sparkles } from 'lucide-react';
import type { ChapterSubMaterialItem } from '../../lib/curriculumHelpers';
import type { ClassRoom, CurriculumItem, Textbook } from '../../types/pai';

interface ChapterPickerPanelProps {
  activeClass: ClassRoom;
  activeSubject: string;
  applySubMaterial: (ch: CurriculumItem, zeroIndex: number, planItem?: ChapterSubMaterialItem) => void;
  availableChapters: CurriculumItem[];
  chapterSubPlan: ChapterSubMaterialItem[];
  handleSelectChapter: (chapterId: string) => void;
  nextTopic: string;
  selectedBook: Textbook | null;
  selectedChapter: CurriculumItem | null;
  selectedChapterId: string;
  selectedSubIdx: number | null;
  topic: string;
}

export function ChapterPickerPanel({
  activeClass,
  activeSubject,
  applySubMaterial,
  availableChapters,
  chapterSubPlan,
  handleSelectChapter,
  nextTopic,
  selectedBook,
  selectedChapter,
  selectedChapterId,
  selectedSubIdx,
  topic,
}: ChapterPickerPanelProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-emerald-700 shrink-0" />
          <span className="text-xs font-bold text-slate-900">
            Pilih Bab &amp; Sub-Materi Buku Ajar (Kelas {activeClass.gradeLevel})
          </span>
        </div>
        {selectedBook && (
          <span className="text-[11px] font-medium text-slate-600">
            Buku: {selectedBook.title}
            {selectedChapter?.pageRange ? ` · ${selectedChapter.pageRange}` : ''}
          </span>
        )}
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
            1. Pilih Bab ({activeSubject})
          </label>
          <select
            value={selectedChapterId}
            onChange={(e) => handleSelectChapter(e.target.value)}
            className="w-full px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-800"
          >
            <option value="">-- Pilih Bab Resmi --</option>
            {availableChapters.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.kdCode ? `${ch.kdCode}: ` : ''}
                {ch.topicTitle} (Sem {ch.semester} · {ch.allocationJp} JP)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
            2. Pilih Sub-Materi {selectedChapter ? `(${selectedChapter.kdCode || 'Bab Terpilih'})` : ''}
          </label>
          {selectedChapter ? (
            <select
              value={selectedSubIdx === null ? '' : String(selectedSubIdx)}
              onChange={(e) => {
                const idx = Number(e.target.value);
                if (!Number.isNaN(idx) && chapterSubPlan[idx]) {
                  applySubMaterial(selectedChapter, idx, chapterSubPlan[idx]);
                }
              }}
              className="w-full px-3 py-2 text-xs font-medium border border-emerald-400 rounded-lg bg-emerald-50/40 text-slate-900"
            >
              {chapterSubPlan.map((p, idx) => (
                <option key={p.index} value={idx}>
                  Pertemuan {p.index}: {p.label}
                </option>
              ))}
            </select>
          ) : (
            <div className="px-3 py-2 text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg bg-slate-50">
              Pilih Bab terlebih dahulu untuk menampilkan sub-materi bab tersebut.
            </div>
          )}
        </div>
      </div>

      {/* Exclusive sub-materials button strip for the chosen Bab */}
      {selectedChapter && chapterSubPlan.length > 0 && (
        <div className="pt-2 border-t border-slate-100 space-y-2">
          <p className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
            <span>
              Sub-Materi Khusus {selectedChapter.kdCode || selectedChapter.topicTitle} (klik untuk menerapkan ke Absensi &amp; Jurnal):
            </span>
          </p>
          <div className="grid sm:grid-cols-2 gap-2">
            {chapterSubPlan.map((plan, idx) => {
              const active = selectedSubIdx === idx;
              return (
                <button
                  key={plan.index}
                  type="button"
                  onClick={() => applySubMaterial(selectedChapter, idx, plan)}
                  className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                    active
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold'
                      : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="font-mono text-[11px] text-emerald-800 font-bold">
                    {plan.index}.{' '}
                  </span>
                  <span>{plan.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      {topic && (
        <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            <strong className="text-slate-800">Materi terpilih:</strong> {topic}
          </span>
          {nextTopic && (
            <span className="text-slate-500">· Lanjutan: {nextTopic}</span>
          )}
        </div>
      )}
    </div>
  );
}
