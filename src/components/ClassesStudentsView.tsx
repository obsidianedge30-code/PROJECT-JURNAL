import { useMemo, useState } from 'react';
import type { ClassRoom, Student, TeacherProfile } from '../types/pai';
import { ClassForm } from './classes-students/ClassForm';
import { ClassesEmptyState } from './classes-students/ClassesEmptyState';
import { ClassesHeader } from './classes-students/ClassesHeader';
import { ClassSelectorList } from './classes-students/ClassSelectorList';
import { StudentRosterPanel } from './classes-students/StudentRosterPanel';
import { useClassManager } from './classes-students/useClassManager';
import { useStudentManager } from './classes-students/useStudentManager';

interface ClassesStudentsViewProps {
  uid: string;
  profile: TeacherProfile | null;
  classes: ClassRoom[];
  students: Student[];
  selectedClassId: string;
  onSelectClass: (classId: string) => void;
  onRefreshAll: () => Promise<void>;
}

export function ClassesStudentsView({
  uid,
  profile,
  classes,
  students,
  selectedClassId,
  onSelectClass,
  onRefreshAll,
}: ClassesStudentsViewProps) {


  const [actionError, setActionError] = useState<string | null>(null);

  const {
    academicYear,
    className,
    confirmDeleteClassId,
    deletingClassId,
    editingClass,
    gradeLevel,
    handleDeleteClass,
    handleSaveClass,
    homeroomTeacher,
    openEditClass,
    openNewClass,
    savingClass,
    setAcademicYear,
    setClassName,
    setConfirmDeleteClassId,
    setGradeLevel,
    setHomeroomTeacher,
    setShowClassForm,
    showClassForm,
  } = useClassManager({
    onRefreshAll,
    onSelectClass,
    profile,
    setActionError,
    uid,
  });

  const activeClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) || classes[0] || null,
    [classes, selectedClassId]
  );

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.classId === activeClass?.id)
        .sort((a, b) => a.orderIndex - b.orderIndex || a.name.localeCompare(b.name)),
    [students, activeClass]
  );

  const {
    bulkText,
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
  } = useStudentManager({
    activeClass,
    classStudents,
    onRefreshAll,
    setActionError,
    uid,
  });




  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <ClassesHeader
        openNewClass={openNewClass}
      />

      {/* Add/Edit Class Form */}
      {showClassForm && (
        <ClassForm
          academicYear={academicYear}
          className={className}
          editingClass={editingClass}
          gradeLevel={gradeLevel}
          handleSaveClass={handleSaveClass}
          homeroomTeacher={homeroomTeacher}
          savingClass={savingClass}
          setAcademicYear={setAcademicYear}
          setClassName={setClassName}
          setGradeLevel={setGradeLevel}
          setHomeroomTeacher={setHomeroomTeacher}
          setShowClassForm={setShowClassForm}
        />
      )}

      {classes.length === 0 ? (
        <ClassesEmptyState
          openNewClass={openNewClass}
        />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Class Selector List */}
          <ClassSelectorList
            actionError={actionError}
            activeClass={activeClass}
            classes={classes}
            confirmDeleteClassId={confirmDeleteClassId}
            deletingClassId={deletingClassId}
            handleDeleteClass={handleDeleteClass}
            onSelectClass={onSelectClass}
            openEditClass={openEditClass}
            setConfirmDeleteClassId={setConfirmDeleteClassId}
            students={students}
          />

          {/* Student Roster Panel */}
          {activeClass && (
            <StudentRosterPanel
              activeClass={activeClass}
              bulkText={bulkText}
              classStudents={classStudents}
              defaultGender={defaultGender}
              deletingStudentId={deletingStudentId}
              editingStudent={editingStudent}
              handleAppendDraftRows={handleAppendDraftRows}
              handleDeleteStudent={handleDeleteStudent}
              handleOpenAddStudents={handleOpenAddStudents}
              handleParsePasteToBoxes={handleParsePasteToBoxes}
              handleRemoveDraftRow={handleRemoveDraftRow}
              handleSaveEditStudent={handleSaveEditStudent}
              handleSaveStudentDrafts={handleSaveStudentDrafts}
              handleUpdateDraft={handleUpdateDraft}
              inputMode={inputMode}
              savingStudents={savingStudents}
              setBulkText={setBulkText}
              setDefaultGender={setDefaultGender}
              setEditingStudent={setEditingStudent}
              setInputMode={setInputMode}
              setShowAddStudents={setShowAddStudents}
              setStuGender={setStuGender}
              setStuName={setStuName}
              setStuNis={setStuNis}
              showAddStudents={showAddStudents}
              startEditStudent={startEditStudent}
              stuGender={stuGender}
              stuName={stuName}
              stuNis={stuNis}
              studentDrafts={studentDrafts}
            />
          )}
        </div>
      )}
    </div>
  );
}
