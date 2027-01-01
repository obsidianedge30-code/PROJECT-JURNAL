import type { Dispatch, SetStateAction, FormEvent } from 'react';
import type { ClassRoom } from '../../types/pai';
import type { StudentDraft } from './useStudentManager';

interface AddStudentsPanelProps {
  activeClass: ClassRoom;
  bulkText: string;
  defaultGender: 'L' | 'P';
  handleAppendDraftRows: (count: number) => void;
  handleParsePasteToBoxes: () => void;
  handleRemoveDraftRow: (rowId: string) => void;
  handleSaveStudentDrafts: (e: FormEvent) => void;
  handleUpdateDraft: (rowId: string, field: 'nis' | 'name' | 'gender', value: string) => void;
  inputMode: 'grid' | 'paste';
  savingStudents: boolean;
  setBulkText: Dispatch<SetStateAction<string>>;
  setDefaultGender: Dispatch<SetStateAction<'L' | 'P'>>;
  setInputMode: Dispatch<SetStateAction<'grid' | 'paste'>>;
  setShowAddStudents: Dispatch<SetStateAction<boolean>>;
  studentDrafts: StudentDraft[];
}

import { AddStudentsGridForm } from './AddStudentsGridForm';
import { AddStudentsHeader } from './AddStudentsHeader';
import { AddStudentsPastePanel } from './AddStudentsPastePanel';

export function AddStudentsPanel({
  activeClass,
  bulkText,
  defaultGender,
  handleAppendDraftRows,
  handleParsePasteToBoxes,
  handleRemoveDraftRow,
  handleSaveStudentDrafts,
  handleUpdateDraft,
  inputMode,
  savingStudents,
  setBulkText,
  setDefaultGender,
  setInputMode,
  setShowAddStudents,
  studentDrafts,
}: AddStudentsPanelProps) {
  return (
    <div className="p-5 bg-slate-50 border-b border-slate-200 space-y-4">
      <AddStudentsHeader
        activeClass={activeClass}
        inputMode={inputMode}
        setInputMode={setInputMode}
      />

      {inputMode === 'paste' ? (
        <AddStudentsPastePanel
          bulkText={bulkText}
          defaultGender={defaultGender}
          handleParsePasteToBoxes={handleParsePasteToBoxes}
          setBulkText={setBulkText}
          setDefaultGender={setDefaultGender}
        />
      ) : (
        <AddStudentsGridForm
          handleAppendDraftRows={handleAppendDraftRows}
          handleRemoveDraftRow={handleRemoveDraftRow}
          handleSaveStudentDrafts={handleSaveStudentDrafts}
          handleUpdateDraft={handleUpdateDraft}
          savingStudents={savingStudents}
          setShowAddStudents={setShowAddStudents}
          studentDrafts={studentDrafts}
        />
      )}
    </div>
  );
}
