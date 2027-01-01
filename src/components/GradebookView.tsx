import { useMemo } from 'react';
import { getSubjectTheme } from '../lib/subjectTheme';
import { AssessmentForm } from './gradebook/AssessmentForm';
import { GradebookEmptyState } from './gradebook/GradebookEmptyState';
import { GradebookHeader } from './gradebook/GradebookHeader';
import { LedgerPanel } from './gradebook/LedgerPanel';
import { SubjectSwitcher } from './gradebook/SubjectSwitcher';
import { useAssessmentForm } from './gradebook/useAssessmentForm';
import { useGradebookGrades } from './gradebook/useGradebookGrades';
import { subjectUsesPaiElements, type Assessment, type ClassRoom, type Student, type TeacherProfile } from '../types/pai';

interface GradebookViewProps {
  uid: string;
  profile: TeacherProfile | null;
  subjects: string[];
  classes: ClassRoom[];
  students: Student[];
  assessments: Assessment[];
  selectedClassId: string;
  selectedSubject: string;
  onSelectClass: (classId: string) => void;
  onSelectSubject: (subject: string) => void;
  onRefreshAll: () => Promise<void>;
}

export function GradebookView({
  uid,
  profile,
  subjects,
  classes,
  students,
  assessments,
  selectedClassId,
  selectedSubject,
  onSelectClass,
  onSelectSubject,
  onRefreshAll,
}: GradebookViewProps) {
  const kktp = profile?.kktp ?? 75;
  const activeSubject = subjects.includes(selectedSubject) ? selectedSubject : subjects[0];
  const subjectTheme = getSubjectTheme(activeSubject, subjects);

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

  const classAssessments = useMemo(
    () =>
      assessments.filter(
        (a) => a.classId === activeClass?.id && (a.subject || subjects[0]) === activeSubject
      ),
    [assessments, activeClass, activeSubject, subjects]
  );


  const showPaiElements = subjectUsesPaiElements(activeSubject);

  const {
    category,
    creatingAssessment,
    date,
    deletingAssessmentId,
    elementPai,
    handleCreateAssessment,
    handleDeleteAssessment,
    setCategory,
    setDate,
    setElementPai,
    setShowAddForm,
    setTitle,
    setWeight,
    showAddForm,
    title,
    weight,
  } = useAssessmentForm({ activeClass, activeSubject, onRefreshAll, showPaiElements, uid });

  const {
    computeAverage,
    draftScores,
    handleExportCsv,
    handleSaveScores,
    loadingGrades,
    savedNotice,
    savingGrades,
    setDraftScores,
    setSavedNotice,
  } = useGradebookGrades({
    activeClass,
    activeSubject,
    assessments,
    classAssessments,
    classStudents,
    kktp,
    uid,
  });


  return (
    <div className="space-y-6">
      <GradebookHeader
        activeClass={activeClass}
        activeSubject={activeSubject}
        classes={classes}
        kktp={kktp}
        onSelectClass={onSelectClass}
        setSavedNotice={setSavedNotice}
        setShowAddForm={setShowAddForm}
        subjectTheme={subjectTheme}
      />

      {/* Contrasting Subject Switcher */}
      <SubjectSwitcher
        activeSubject={activeSubject}
        onSelectSubject={onSelectSubject}
        setSavedNotice={setSavedNotice}
        subjects={subjects}
      />

      {showAddForm && activeClass && (
        <AssessmentForm
          activeClass={activeClass}
          activeSubject={activeSubject}
          category={category}
          creatingAssessment={creatingAssessment}
          date={date}
          elementPai={elementPai}
          handleCreateAssessment={handleCreateAssessment}
          setCategory={setCategory}
          setDate={setDate}
          setElementPai={setElementPai}
          setShowAddForm={setShowAddForm}
          setTitle={setTitle}
          setWeight={setWeight}
          showPaiElements={showPaiElements}
          subjectTheme={subjectTheme}
          title={title}
          weight={weight}
        />
      )}

      {!activeClass || classStudents.length === 0 ? (
        <GradebookEmptyState
          activeClass={activeClass}
        />
      ) : (
        <LedgerPanel
          activeClass={activeClass}
          activeSubject={activeSubject}
          classAssessments={classAssessments}
          classStudents={classStudents}
          computeAverage={computeAverage}
          deletingAssessmentId={deletingAssessmentId}
          draftScores={draftScores}
          handleDeleteAssessment={handleDeleteAssessment}
          handleExportCsv={handleExportCsv}
          handleSaveScores={handleSaveScores}
          kktp={kktp}
          loadingGrades={loadingGrades}
          savedNotice={savedNotice}
          savingGrades={savingGrades}
          setDraftScores={setDraftScores}
          subjectTheme={subjectTheme}
        />
      )}
    </div>
  );
}
