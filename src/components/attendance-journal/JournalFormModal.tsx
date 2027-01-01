import type { Dispatch, FormEvent, SetStateAction } from 'react';
import type { ChapterSubMaterialItem } from '../../lib/curriculumHelpers';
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

import { JournalChapterPicker } from './JournalChapterPicker';
import { JournalHeaderFields } from './JournalHeaderFields';
import { JournalMetaFields } from './JournalMetaFields';
import { JournalTextFields } from './JournalTextFields';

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
          <JournalHeaderFields
            classes={classes}
            jClassId={jClassId}
            jDate={jDate}
            jSubject={jSubject}
            setJChapterId={setJChapterId}
            setJClassId={setJClassId}
            setJDate={setJDate}
            setJElementPai={setJElementPai}
            setJSubIdx={setJSubIdx}
            setJSubject={setJSubject}
            subjects={subjects}
          />

          <JournalChapterPicker
            jAvailableChapters={jAvailableChapters}
            jChapterId={jChapterId}
            jChapterSubPlan={jChapterSubPlan}
            jClassObj={jClassObj}
            jSelectedChapter={jSelectedChapter}
            jSubIdx={jSubIdx}
            jSubject={jSubject}
            setJActivities={setJActivities}
            setJChapterId={setJChapterId}
            setJElementPai={setJElementPai}
            setJFollowUp={setJFollowUp}
            setJObjective={setJObjective}
            setJSubIdx={setJSubIdx}
            setJTopic={setJTopic}
            textbookById={textbookById}
          />

          <JournalMetaFields
            jAttendanceSummary={jAttendanceSummary}
            jElementPai={jElementPai}
            jPeriodRange={jPeriodRange}
            jSubject={jSubject}
            setJAttendanceSummary={setJAttendanceSummary}
            setJElementPai={setJElementPai}
            setJPeriodRange={setJPeriodRange}
          />

          <JournalTextFields
            jActivities={jActivities}
            jFollowUp={jFollowUp}
            jObjective={jObjective}
            jReflection={jReflection}
            jTopic={jTopic}
            setJActivities={setJActivities}
            setJFollowUp={setJFollowUp}
            setJObjective={setJObjective}
            setJReflection={setJReflection}
            setJTopic={setJTopic}
          />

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
