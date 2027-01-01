import type { Dispatch, FormEvent, SetStateAction } from 'react';
import type { ClassRoom, Student } from '../../types/pai';
import type { StudentDraft } from './useStudentManager';

interface StudentRosterPanelProps {
  activeClass: ClassRoom;
  bulkText: string;
  classStudents: Student[];
  defaultGender: 'L' | 'P';
  deletingStudentId: string | null;
  editingStudent: Student | null;
  handleAppendDraftRows: (count: number) => void;
  handleDeleteStudent: (s: Student) => void;
  handleOpenAddStudents: () => void;
  handleParsePasteToBoxes: () => void;
  handleRemoveDraftRow: (rowId: string) => void;
  handleSaveEditStudent: (e: FormEvent) => void;
  handleSaveStudentDrafts: (e: FormEvent) => void;
  handleUpdateDraft: (rowId: string, field: 'nis' | 'name' | 'gender', value: string) => void;
  inputMode: 'grid' | 'paste';
  savingStudents: boolean;
  setBulkText: Dispatch<SetStateAction<string>>;
  setDefaultGender: Dispatch<SetStateAction<'L' | 'P'>>;
  setEditingStudent: Dispatch<SetStateAction<Student | null>>;
  setInputMode: Dispatch<SetStateAction<'grid' | 'paste'>>;
  setShowAddStudents: Dispatch<SetStateAction<boolean>>;
  setStuGender: Dispatch<SetStateAction<'L' | 'P'>>;
  setStuName: Dispatch<SetStateAction<string>>;
  setStuNis: Dispatch<SetStateAction<string>>;
  showAddStudents: boolean;
  startEditStudent: (s: Student) => void;
  stuGender: 'L' | 'P';
  stuName: string;
  stuNis: string;
  studentDrafts: StudentDraft[];
}

import { AddStudentsPanel } from './AddStudentsPanel';
import { EditStudentForm } from './EditStudentForm';
import { RosterHeader } from './RosterHeader';
import { StudentRosterTable } from './StudentRosterTable';

export function StudentRosterPanel({
  activeClass,
  bulkText,
  classStudents,
  defaultGender,
  deletingStudentId,
  editingStudent,
  handleAppendDraftRows,
  handleDeleteStudent,
  handleOpenAddStudents,
  handleParsePasteToBoxes,
  handleRemoveDraftRow,
  handleSaveEditStudent,
  handleSaveStudentDrafts,
  handleUpdateDraft,
  inputMode,
  savingStudents,
  setBulkText,
  setDefaultGender,
  setEditingStudent,
  setInputMode,
  setShowAddStudents,
  setStuGender,
  setStuName,
  setStuNis,
  showAddStudents,
  startEditStudent,
  stuGender,
  stuName,
  stuNis,
  studentDrafts,
}: StudentRosterPanelProps) {
  return (
    <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
      <RosterHeader
        activeClass={activeClass}
        classStudents={classStudents}
        handleOpenAddStudents={handleOpenAddStudents}
      />

      {showAddStudents && (
        <AddStudentsPanel
          activeClass={activeClass}
          bulkText={bulkText}
          defaultGender={defaultGender}
          handleAppendDraftRows={handleAppendDraftRows}
          handleParsePasteToBoxes={handleParsePasteToBoxes}
          handleRemoveDraftRow={handleRemoveDraftRow}
          handleSaveStudentDrafts={handleSaveStudentDrafts}
          handleUpdateDraft={handleUpdateDraft}
          inputMode={inputMode}
          savingStudents={savingStudents}
          setBulkText={setBulkText}
          setDefaultGender={setDefaultGender}
          setInputMode={setInputMode}
          setShowAddStudents={setShowAddStudents}
          studentDrafts={studentDrafts}
        />
      )}

      {editingStudent && (
        <EditStudentForm
          handleSaveEditStudent={handleSaveEditStudent}
          savingStudents={savingStudents}
          setEditingStudent={setEditingStudent}
          setStuGender={setStuGender}
          setStuName={setStuName}
          setStuNis={setStuNis}
          stuGender={stuGender}
          stuName={stuName}
          stuNis={stuNis}
        />
      )}

      <StudentRosterTable
        activeClass={activeClass}
        classStudents={classStudents}
        deletingStudentId={deletingStudentId}
        handleDeleteStudent={handleDeleteStudent}
        startEditStudent={startEditStudent}
      />
    </section>
  );
}
