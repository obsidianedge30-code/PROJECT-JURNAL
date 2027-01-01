import type { SubjectTheme } from '../../lib/subjectTheme';
import type { LkpdWorksheet } from '../../types/pai';
import { GenerateLkpdModal } from './GenerateLkpdModal';
import { LkpdEditorModal } from './LkpdEditorModal';
import type { useLkpdEditor } from './useLkpdEditor';

interface LkpdModalsProps {
  editor: ReturnType<typeof useLkpdEditor>;
  subjects: string[];
  lkpds: LkpdWorksheet[];
  editorTheme: SubjectTheme;
  editorUsesElements: boolean;
}

export function LkpdModals({ editor, subjects, lkpds, editorTheme, editorUsesElements }: LkpdModalsProps) {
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
  handleSaveEditor,
  pickerSearch,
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
  } = editor;

  return (
    <>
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
    </>
  );
}
