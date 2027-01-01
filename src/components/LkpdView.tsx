import { getSubjectTheme } from '../lib/subjectTheme';
import { GenerateLkpdModal } from './lkpd/GenerateLkpdModal';
import { LkpdEditorModal } from './lkpd/LkpdEditorModal';
import { LkpdEmptyState } from './lkpd/LkpdEmptyState';
import { LkpdFeedbackBanner } from './lkpd/LkpdFeedbackBanner';
import { LkpdFilterBar } from './lkpd/LkpdFilterBar';
import { LkpdHeader } from './lkpd/LkpdHeader';
import { LkpdList } from './lkpd/LkpdList';
import { LkpdSheetPreview } from './lkpd/LkpdSheetPreview';
import { useLkpdEditor } from './lkpd/useLkpdEditor';
import { useLkpdLibrary } from './lkpd/useLkpdLibrary';
import { subjectUsesPaiElements, type CurriculumItem, type LkpdWorksheet, type TeacherProfile, type Textbook } from '../types/pai';

interface LkpdViewProps {
  uid: string;
  profile: TeacherProfile | null;
  subjects: string[];
  lkpds: LkpdWorksheet[];
  curriculumItems: CurriculumItem[];
  textbooks: Textbook[];
  initialSelectedLkpdId?: string;
  initialFilterBookId?: string;
  onClearExternalFilter?: () => void;
  onRefreshAll: () => Promise<void>;
  onNavigateToBooks: () => void;
}


export function LkpdView({
  uid,
  profile,
  subjects,
  lkpds,
  curriculumItems,
  textbooks,
  initialSelectedLkpdId,
  initialFilterBookId,
  onClearExternalFilter,
  onRefreshAll,
  onNavigateToBooks,
}: LkpdViewProps) {

  // Edit / Create Manual Modal


  const {
    activeLkpd,
    confirmDeleteId,
    deletingId,
    feedback,
    filterBookId,
    filterGrade,
    filterSemester,
    filterSubject,
    filteredLkpds,
    handleDelete,
    includeRubricInPrint,
    searchQuery,
    setConfirmDeleteId,
    setFeedback,
    setFilterBookId,
    setFilterGrade,
    setFilterSemester,
    setFilterSubject,
    setIncludeRubricInPrint,
    setSearchQuery,
    setSelectedId,
    textbookById,
  } = useLkpdLibrary({
    initialFilterBookId,
    initialSelectedLkpdId,
    lkpds,
    onRefreshAll,
    textbooks,
  });


  const {
    editingLkpd,
    filteredCurriculumChoices,
    formActivities,
    formCompetencyBasic,
    formElement,
    formGrade,
    formIndicators,
    formKdCode,
    formLkpdTitle,
    formMinutes,
    formObjectives,
    formRubric,
    formSemester,
    formSteps,
    formSubject,
    formTools,
    formTopicTitle,
    generatingForId,
    handleGenerateFromCurriculum,
    handleRegenerateActive,
    handleSaveEditor,
    openEditModal,
    openManualCreate,
    pickerSearch,
    regenerating,
    saving,
    setFormActivities,
    setFormCompetencyBasic,
    setFormElement,
    setFormGrade,
    setFormIndicators,
    setFormKdCode,
    setFormLkpdTitle,
    setFormMinutes,
    setFormObjectives,
    setFormRubric,
    setFormSemester,
    setFormSteps,
    setFormSubject,
    setFormTools,
    setFormTopicTitle,
    setPickerSearch,
    setShowEditor,
    setShowPickerModal,
    showEditor,
    showPickerModal,
  } = useLkpdEditor({
    curriculumItems,
    filterGrade,
    filterSemester,
    filterSubject,
    onRefreshAll,
    profile,
    setFeedback,
    setSelectedId,
    subjects,
    uid,
  });


  const activeTheme = activeLkpd
    ? getSubjectTheme(activeLkpd.subject, subjects)
    : getSubjectTheme(subjects[0], subjects);
  const editorTheme = getSubjectTheme(formSubject || subjects[0], subjects);
  const editorUsesElements = subjectUsesPaiElements(formSubject || subjects[0]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <LkpdHeader
        openManualCreate={openManualCreate}
        setPickerSearch={setPickerSearch}
        setShowPickerModal={setShowPickerModal}
      />

      {/* Feedback */}
      <LkpdFeedbackBanner
        feedback={feedback}
      />

      {/* Filter Bar */}
      <LkpdFilterBar
        filterBookId={filterBookId}
        filterGrade={filterGrade}
        filterSemester={filterSemester}
        filterSubject={filterSubject}
        filteredLkpds={filteredLkpds}
        onClearExternalFilter={onClearExternalFilter}
        searchQuery={searchQuery}
        setFilterBookId={setFilterBookId}
        setFilterGrade={setFilterGrade}
        setFilterSemester={setFilterSemester}
        setFilterSubject={setFilterSubject}
        setSearchQuery={setSearchQuery}
        subjects={subjects}
        textbooks={textbooks}
      />

      {/* Empty State or Master-Detail Printable Workspace */}
      {filteredLkpds.length === 0 ? (
        <LkpdEmptyState
          curriculumItems={curriculumItems}
          lkpds={lkpds}
          onNavigateToBooks={onNavigateToBooks}
          setShowPickerModal={setShowPickerModal}
        />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left Master List */}
          <LkpdList
            activeLkpd={activeLkpd}
            filteredLkpds={filteredLkpds}
            setSelectedId={setSelectedId}
            subjects={subjects}
            textbookById={textbookById}
          />

          {/* Right Printable Sheet */}
          {activeLkpd && (
            <LkpdSheetPreview
              activeLkpd={activeLkpd}
              activeTheme={activeTheme}
              confirmDeleteId={confirmDeleteId}
              deletingId={deletingId}
              handleDelete={handleDelete}
              handleRegenerateActive={handleRegenerateActive}
              includeRubricInPrint={includeRubricInPrint}
              openEditModal={openEditModal}
              profile={profile}
              regenerating={regenerating}
              setConfirmDeleteId={setConfirmDeleteId}
              setIncludeRubricInPrint={setIncludeRubricInPrint}
            />
          )}
        </div>
      )}

      {/* Modal 1: Generate from Curriculum Item */}
      {showPickerModal && (
        <GenerateLkpdModal
          filteredCurriculumChoices={filteredCurriculumChoices}
          generatingForId={generatingForId}
          handleGenerateFromCurriculum={handleGenerateFromCurriculum}
          lkpds={lkpds}
          pickerSearch={pickerSearch}
          setPickerSearch={setPickerSearch}
          setShowPickerModal={setShowPickerModal}
          subjects={subjects}
        />
      )}

      {/* Modal 2: Edit / Manual Create LKPD */}
      {showEditor && (
        <LkpdEditorModal
          editingLkpd={editingLkpd}
          editorTheme={editorTheme}
          editorUsesElements={editorUsesElements}
          formActivities={formActivities}
          formCompetencyBasic={formCompetencyBasic}
          formElement={formElement}
          formGrade={formGrade}
          formIndicators={formIndicators}
          formKdCode={formKdCode}
          formLkpdTitle={formLkpdTitle}
          formMinutes={formMinutes}
          formObjectives={formObjectives}
          formRubric={formRubric}
          formSemester={formSemester}
          formSteps={formSteps}
          formSubject={formSubject}
          formTools={formTools}
          formTopicTitle={formTopicTitle}
          handleSaveEditor={handleSaveEditor}
          saving={saving}
          setFormActivities={setFormActivities}
          setFormCompetencyBasic={setFormCompetencyBasic}
          setFormElement={setFormElement}
          setFormGrade={setFormGrade}
          setFormIndicators={setFormIndicators}
          setFormKdCode={setFormKdCode}
          setFormLkpdTitle={setFormLkpdTitle}
          setFormMinutes={setFormMinutes}
          setFormObjectives={setFormObjectives}
          setFormRubric={setFormRubric}
          setFormSemester={setFormSemester}
          setFormSteps={setFormSteps}
          setFormSubject={setFormSubject}
          setFormTools={setFormTools}
          setFormTopicTitle={setFormTopicTitle}
          setShowEditor={setShowEditor}
          subjects={subjects}
        />
      )}
    </div>
  );
}
