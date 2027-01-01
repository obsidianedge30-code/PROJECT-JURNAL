import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { buildChapterSubMaterialPlan, resolveNextSubMaterialTopic } from '../../lib/curriculumHelpers';
import type { ChapterSubMaterialItem } from '../../lib/curriculumHelpers';
import { PAI_CURRICULUM_TEMPLATES, PAI_ELEMENTS, subjectUsesPaiElements } from '../../types/pai';
import type {
  ClassRoom,
  CurriculumItem,
  ElementPai,
  TeachingJournal,
  Textbook,
} from '../../types/pai';

interface JournalModalProps {
  classes: ClassRoom[];
  editingJournal: TeachingJournal | null;
  handleSaveJournalModal: (e: FormEvent) => void;
  jActivities: string;
  jAttendanceSummary: string;
  jAvailableChapters: CurriculumItem[];
  jChapterId: string;
  jChapterSubPlan: ChapterSubMaterialItem[];
  jClassId: string;
  jClassObj: ClassRoom | null;
  jDate: string;
  jElementPai: ElementPai;
  jFollowUp: string;
  jObjective: string;
  jPeriodRange: string;
  jReflection: string;
  jSaving: boolean;
  jSelectedChapter: CurriculumItem | null;
  jSubIdx: number | null;
  jSubject: string;
  jTopic: string;
  setJActivities: Dispatch<SetStateAction<string>>;
  setJAttendanceSummary: Dispatch<SetStateAction<string>>;
  setJChapterId: Dispatch<SetStateAction<string>>;
  setJClassId: Dispatch<SetStateAction<string>>;
  setJDate: Dispatch<SetStateAction<string>>;
  setJElementPai: Dispatch<SetStateAction<ElementPai>>;
  setJFollowUp: Dispatch<SetStateAction<string>>;
  setJObjective: Dispatch<SetStateAction<string>>;
  setJPeriodRange: Dispatch<SetStateAction<string>>;
  setJReflection: Dispatch<SetStateAction<string>>;
  setJSubIdx: Dispatch<SetStateAction<number | null>>;
  setJSubject: Dispatch<SetStateAction<string>>;
  setJTopic: Dispatch<SetStateAction<string>>;
  setShowJournalModal: Dispatch<SetStateAction<boolean>>;
  subjects: string[];
  textbookById: Map<string, Textbook>;
}

export function JournalFormModal({
  classes,
  editingJournal,
  handleSaveJournalModal,
  jActivities,
  jAttendanceSummary,
  jAvailableChapters,
  jChapterId,
  jChapterSubPlan,
  jClassId,
  jClassObj,
  jDate,
  jElementPai,
  jFollowUp,
  jObjective,
  jPeriodRange,
  jReflection,
  jSaving,
  jSelectedChapter,
  jSubIdx,
  jSubject,
  jTopic,
  setJActivities,
  setJAttendanceSummary,
  setJChapterId,
  setJClassId,
  setJDate,
  setJElementPai,
  setJFollowUp,
  setJObjective,
  setJPeriodRange,
  setJReflection,
  setJSubIdx,
  setJSubject,
  setJTopic,
  setShowJournalModal,
  subjects,
  textbookById,
}: JournalModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 no-print">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">
            {editingJournal ? 'Ubah Catatan Jurnal' : 'Tulis Jurnal Mengajar'}
          </h3>
          <button
            type="button"
            onClick={() => setShowJournalModal(false)}
            className="text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            Tutup
          </button>
        </div>

        <form
          onSubmit={(e) => void handleSaveJournalModal(e)}
          className="flex-1 overflow-y-auto p-5 space-y-4"
        >
          <div className="grid sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Mata Pelajaran
              </label>
              <select
                value={jSubject}
                onChange={(e) => {
                  const nextSubj = e.target.value;
                  setJSubject(nextSubj);
                  setJChapterId('');
                  setJSubIdx(null);
                  setJElementPai(
                    subjectUsesPaiElements(nextSubj) ? "Al-Qur'an dan Hadis" : 'Umum'
                  );
                }}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {subjects.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Kelas</label>
              <select
                value={jClassId}
                onChange={(e) => {
                  setJClassId(e.target.value);
                  setJChapterId('');
                  setJSubIdx(null);
                }}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>Kelas {c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal</label>
              <input
                type="date"
                required
                value={jDate}
                onChange={(e) => setJDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* Bab -> Sub-Materi Picker inside Journal Modal */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  1. Pilih Bab ({jSubject} · Kelas {jClassObj?.gradeLevel || ''})
                </label>
                <select
                  value={jChapterId}
                  onChange={(e) => {
                    const chId = e.target.value;
                    setJChapterId(chId);
                    setJSubIdx(null);
                    const ch = jAvailableChapters.find((c) => c.id === chId);
                    if (ch) {
                      if (subjectUsesPaiElements(jSubject)) {
                        setJElementPai(ch.elementPai === 'Umum' ? "Al-Qur'an dan Hadis" : ch.elementPai);
                      }
                      const plans = buildChapterSubMaterialPlan(
                        ch,
                        ch.bookId ? textbookById.get(ch.bookId) || null : null
                      );
                      if (plans[0]) {
                        setJSubIdx(0);
                        setJTopic(plans[0].fullTopic);
                        setJObjective(ch.competencyBasic.slice(0, 500));
                        setJActivities(plans[0].activityHint);
                        setJFollowUp(
                          `Materi berikutnya: ${resolveNextSubMaterialTopic(jAvailableChapters, ch, 0)}`
                        );
                      }
                    }
                  }}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">-- Pilih Bab --</option>
                  {jAvailableChapters.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.kdCode ? `${ch.kdCode}: ` : ''}
                      {ch.topicTitle}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  2. Pilih Sub-Materi Bab Terpilih
                </label>
                {jSelectedChapter ? (
                  <select
                    value={jSubIdx === null ? '' : String(jSubIdx)}
                    onChange={(e) => {
                      const idx = Number(e.target.value);
                      const p = jChapterSubPlan[idx];
                      if (p && jSelectedChapter) {
                        setJSubIdx(idx);
                        setJTopic(p.fullTopic);
                        setJActivities(p.activityHint);
                        setJFollowUp(
                          `Materi berikutnya: ${resolveNextSubMaterialTopic(
                            jAvailableChapters,
                            jSelectedChapter,
                            idx
                          )}`
                        );
                      }
                    }}
                    className="w-full px-3 py-1.5 text-xs border border-emerald-400 rounded-lg bg-emerald-50/40"
                  >
                    {jChapterSubPlan.map((p, idx) => (
                      <option key={p.index} value={idx}>
                        Pertemuan {p.index}: {p.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const tpl = PAI_CURRICULUM_TEMPLATES[Number(e.target.value)];
                      if (tpl) {
                        setJElementPai(tpl.elementPai);
                        setJTopic(tpl.topic);
                        setJObjective(tpl.learningObjective);
                        setJActivities(tpl.activities);
                      }
                    }}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="" disabled>Atau pilih templat cepat...</option>
                    {PAI_CURRICULUM_TEMPLATES.map((tpl, idx) => (
                      <option key={tpl.topic} value={idx}>
                        Kls {tpl.gradeLevel}: {tpl.topic.slice(0, 36)}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Jam Pelajaran</label>
              <input
                type="text"
                required
                maxLength={30}
                value={jPeriodRange}
                onChange={(e) => setJPeriodRange(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            {subjectUsesPaiElements(jSubject) && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Elemen PAI</label>
                <select
                  value={jElementPai === 'Umum' ? "Al-Qur'an dan Hadis" : jElementPai}
                  onChange={(e) => setJElementPai(e.target.value as ElementPai)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {PAI_ELEMENTS.map((el) => (
                    <option key={el} value={el}>{el}</option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Ringkasan Hadir
              </label>
              <input
                type="text"
                maxLength={120}
                value={jAttendanceSummary}
                onChange={(e) => setJAttendanceSummary(e.target.value)}
                placeholder="H: 30 · S: 1 · I: 0 · A: 0"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Topik / Materi Pokok *
            </label>
            <input
              type="text"
              required
              maxLength={160}
              value={jTopic}
              onChange={(e) => setJTopic(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tujuan Pembelajaran *
              </label>
              <textarea
                rows={3}
                required
                maxLength={500}
                value={jObjective}
                onChange={(e) => setJObjective(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kegiatan Pembelajaran *
              </label>
              <textarea
                rows={3}
                required
                maxLength={1000}
                value={jActivities}
                onChange={(e) => setJActivities(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Refleksi</label>
              <textarea
                rows={2}
                maxLength={600}
                value={jReflection}
                onChange={(e) => setJReflection(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tindak Lanjut</label>
              <textarea
                rows={2}
                maxLength={400}
                value={jFollowUp}
                onChange={(e) => setJFollowUp(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setShowJournalModal(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={jSaving}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg disabled:opacity-50"
            >
              {jSaving ? 'Menyimpan...' : 'Simpan Jurnal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
