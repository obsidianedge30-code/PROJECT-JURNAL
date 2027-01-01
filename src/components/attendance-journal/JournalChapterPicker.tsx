import type { Dispatch, SetStateAction } from 'react';
import { PAI_CURRICULUM_TEMPLATES, subjectUsesPaiElements } from '../../types/pai';
import type { ClassRoom, CurriculumItem, ElementPai, Textbook } from '../../types/pai';
import { buildChapterSubMaterialPlan, resolveNextSubMaterialTopic, type ChapterSubMaterialItem } from '../../lib/curriculumHelpers';

interface JournalChapterPickerProps {
  jAvailableChapters: CurriculumItem[];
  jChapterId: string;
  jChapterSubPlan: ChapterSubMaterialItem[];
  jClassObj: ClassRoom | null;
  jSelectedChapter: CurriculumItem | null;
  jSubIdx: number | null;
  jSubject: string;
  setJActivities: Dispatch<SetStateAction<string>>;
  setJChapterId: Dispatch<SetStateAction<string>>;
  setJElementPai: Dispatch<SetStateAction<ElementPai>>;
  setJFollowUp: Dispatch<SetStateAction<string>>;
  setJObjective: Dispatch<SetStateAction<string>>;
  setJSubIdx: Dispatch<SetStateAction<number | null>>;
  setJTopic: Dispatch<SetStateAction<string>>;
  textbookById: Map<string, Textbook>;
}

export function JournalChapterPicker({
  jAvailableChapters,
  jChapterId,
  jChapterSubPlan,
  jClassObj,
  jSelectedChapter,
  jSubIdx,
  jSubject,
  setJActivities,
  setJChapterId,
  setJElementPai,
  setJFollowUp,
  setJObjective,
  setJSubIdx,
  setJTopic,
  textbookById,
}: JournalChapterPickerProps) {
  return (
    <>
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
    </>
  );
}
