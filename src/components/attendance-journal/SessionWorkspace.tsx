import type { Dispatch, SetStateAction } from 'react';
import type { ChapterSubMaterialItem } from '../../lib/curriculumHelpers';
import type { SubjectTheme } from '../../lib/subjectTheme';
import type {
  AttendanceStatus,
  ClassRoom,
  CurriculumItem,
  Student,
  Textbook,
} from '../../types/pai';

interface SessWorkspaceProps {
  activeClass: ClassRoom;
  activeSessionId: string;
  activeSubject: string;
  applySubMaterial: (ch: CurriculumItem, zeroIndex: number, planItem?: ChapterSubMaterialItem) => void;
  availableChapters: CurriculumItem[];
  chapterSubPlan: ChapterSubMaterialItem[];
  classStudents: Student[];
  counts: { H: number; S: number; I: number; A: number };
  copyingPrevious: boolean;
  date: string;
  onCopyPreviousAttendance: () => void;
  onMarkAllStatus: (status: AttendanceStatus) => void;
  handleSaveUnified: (alsoSaveJournal: boolean) => void;
  handleSelectChapter: (chapterId: string) => void;
  loadingEntries: boolean;
  meetingNumber: string;
  nextTopic: string;
  noteMap: Record<string, string>;
  periodRange: string;
  previousSessionLabel: string | null;
  savedNotice: { type: 'success' | 'error'; text: string } | null;
  saving: boolean;
  selectedBook: Textbook | null;
  selectedChapter: CurriculumItem | null;
  selectedChapterId: string;
  selectedSubIdx: number | null;
  sessionNotes: string;
  setDate: Dispatch<SetStateAction<string>>;
  setMeetingNumber: Dispatch<SetStateAction<string>>;
  setNoteMap: Dispatch<SetStateAction<Record<string, string>>>;
  setPeriodRange: Dispatch<SetStateAction<string>>;
  setSessionNotes: Dispatch<SetStateAction<string>>;
  setStatusMap: Dispatch<SetStateAction<Record<string, AttendanceStatus>>>;
  statusMap: Record<string, AttendanceStatus>;
  subjectTheme: SubjectTheme;
  topic: string;
}

import { AttendanceRollCallPanel } from './AttendanceRollCallPanel';
import { ChapterPickerPanel } from './ChapterPickerPanel';
import { DailyNoteField } from './DailyNoteField';
import { SessionActionFooter } from './SessionActionFooter';
import { SessionHeaderPanel } from './SessionHeaderPanel';

export function SessionWorkspace({
  activeClass,
  activeSessionId,
  activeSubject,
  applySubMaterial,
  availableChapters,
  chapterSubPlan,
  classStudents,
  counts,
  copyingPrevious,
  date,
  onCopyPreviousAttendance,
  onMarkAllStatus,
  handleSaveUnified,
  handleSelectChapter,
  loadingEntries,
  meetingNumber,
  nextTopic,
  noteMap,
  periodRange,
  previousSessionLabel,
  savedNotice,
  saving,
  selectedBook,
  selectedChapter,
  selectedChapterId,
  selectedSubIdx,
  sessionNotes,
  setDate,
  setMeetingNumber,
  setNoteMap,
  setPeriodRange,
  setSessionNotes,
  setStatusMap,
  statusMap,
  subjectTheme,
  topic,
}: SessWorkspaceProps) {
  return (
    <section className={`lg:col-span-8 bg-white border rounded-xl overflow-hidden ${subjectTheme.borderTint}`}>
      <div
        className={`p-5 border-b space-y-4 ${subjectTheme.surfaceTint} ${subjectTheme.headerBorderTint}`}
      >
        <SessionHeaderPanel
          activeClass={activeClass}
          activeSessionId={activeSessionId}
          activeSubject={activeSubject}
          counts={counts}
          copyingPrevious={copyingPrevious}
          date={date}
          onCopyPreviousAttendance={onCopyPreviousAttendance}
          onMarkAllStatus={onMarkAllStatus}
          meetingNumber={meetingNumber}
          periodRange={periodRange}
          previousSessionLabel={previousSessionLabel}
          setDate={setDate}
          setMeetingNumber={setMeetingNumber}
          setPeriodRange={setPeriodRange}
          subjectTheme={subjectTheme}
        />

        {/* STRICT BAB -> SUB-MATERI CASCADING PICKER */}
        <ChapterPickerPanel
          activeClass={activeClass}
          activeSubject={activeSubject}
          applySubMaterial={applySubMaterial}
          availableChapters={availableChapters}
          chapterSubPlan={chapterSubPlan}
          handleSelectChapter={handleSelectChapter}
          nextTopic={nextTopic}
          selectedBook={selectedBook}
          selectedChapter={selectedChapter}
          selectedChapterId={selectedChapterId}
          selectedSubIdx={selectedSubIdx}
          topic={topic}
        />

        {/* Single optional daily note */}
        <DailyNoteField
          savedNotice={savedNotice}
          sessionNotes={sessionNotes}
          setSessionNotes={setSessionNotes}
        />
      </div>

      {/* Attendance Roll Call Table */}
      <AttendanceRollCallPanel
        classStudents={classStudents}
        loadingEntries={loadingEntries}
        noteMap={noteMap}
        setNoteMap={setNoteMap}
        setStatusMap={setStatusMap}
        statusMap={statusMap}
      />

      {/* Unified Action Footer */}
      <SessionActionFooter
        handleSaveUnified={handleSaveUnified}
        saving={saving}
      />
    </section>
  );
}
