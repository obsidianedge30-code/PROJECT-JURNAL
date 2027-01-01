import { X } from 'lucide-react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import type { ElementPai, LkpdWorksheet } from '../../types/pai';

interface LkpdEditorModalProps {
  editingLkpd: LkpdWorksheet | null;
  editorTheme: SubjectTheme;
  editorUsesElements: boolean;
  formActivities: string;
  formCompetencyBasic: string;
  formElement: ElementPai;
  formGrade: '7' | '8' | '9';
  formIndicators: string;
  formKdCode: string;
  formLkpdTitle: string;
  formMinutes: string;
  formObjectives: string;
  formRubric: string;
  formSemester: 'Ganjil' | 'Genap';
  formSteps: string;
  formSubject: string;
  formTools: string;
  formTopicTitle: string;
  handleSaveEditor: (e: FormEvent) => void;
  saving: boolean;
  setFormActivities: Dispatch<SetStateAction<string>>;
  setFormCompetencyBasic: Dispatch<SetStateAction<string>>;
  setFormElement: Dispatch<SetStateAction<ElementPai>>;
  setFormGrade: Dispatch<SetStateAction<'7' | '8' | '9'>>;
  setFormIndicators: Dispatch<SetStateAction<string>>;
  setFormKdCode: Dispatch<SetStateAction<string>>;
  setFormLkpdTitle: Dispatch<SetStateAction<string>>;
  setFormMinutes: Dispatch<SetStateAction<string>>;
  setFormObjectives: Dispatch<SetStateAction<string>>;
  setFormRubric: Dispatch<SetStateAction<string>>;
  setFormSemester: Dispatch<SetStateAction<'Ganjil' | 'Genap'>>;
  setFormSteps: Dispatch<SetStateAction<string>>;
  setFormSubject: Dispatch<SetStateAction<string>>;
  setFormTools: Dispatch<SetStateAction<string>>;
  setFormTopicTitle: Dispatch<SetStateAction<string>>;
  setShowEditor: Dispatch<SetStateAction<boolean>>;
  subjects: string[];
}

import { LkpdActivityFields } from './LkpdActivityFields';
import { LkpdIdentityFields } from './LkpdIdentityFields';
import { LkpdPlanningFields } from './LkpdPlanningFields';
import { LkpdTitleFields } from './LkpdTitleFields';

export function LkpdEditorModal({
  editingLkpd,
  editorTheme,
  editorUsesElements,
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
  handleSaveEditor,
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
  setShowEditor,
  subjects,
}: LkpdEditorModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 no-print">
      <form
        onSubmit={handleSaveEditor}
        className="bg-white rounded-xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">
            {editingLkpd ? 'Ubah Isi LKPD Siswa' : 'Buat LKPD Siswa Baru'}
          </h3>
          <button
            type="button"
            onClick={() => setShowEditor(false)}
            className="p-1.5 text-slate-500 hover:text-slate-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <LkpdIdentityFields
            editorUsesElements={editorUsesElements}
            formElement={formElement}
            formGrade={formGrade}
            formKdCode={formKdCode}
            formMinutes={formMinutes}
            formSemester={formSemester}
            formSubject={formSubject}
            setFormElement={setFormElement}
            setFormGrade={setFormGrade}
            setFormKdCode={setFormKdCode}
            setFormMinutes={setFormMinutes}
            setFormSemester={setFormSemester}
            setFormSubject={setFormSubject}
            subjects={subjects}
          />

          <LkpdTitleFields
            formLkpdTitle={formLkpdTitle}
            formTopicTitle={formTopicTitle}
            setFormLkpdTitle={setFormLkpdTitle}
            setFormTopicTitle={setFormTopicTitle}
          />

          <LkpdPlanningFields
            formCompetencyBasic={formCompetencyBasic}
            formIndicators={formIndicators}
            formObjectives={formObjectives}
            setFormCompetencyBasic={setFormCompetencyBasic}
            setFormIndicators={setFormIndicators}
            setFormObjectives={setFormObjectives}
          />

          <LkpdActivityFields
            formActivities={formActivities}
            formRubric={formRubric}
            formSteps={formSteps}
            formTools={formTools}
            setFormActivities={setFormActivities}
            setFormRubric={setFormRubric}
            setFormSteps={setFormSteps}
            setFormTools={setFormTools}
          />
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-end gap-3 bg-slate-50">
          <button
            type="button"
            onClick={() => setShowEditor(false)}
            className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors disabled:opacity-60 ${editorTheme.solidButton}`}
          >
            {saving ? 'Menyimpan...' : 'Simpan LKPD'}
          </button>
        </div>
      </form>
    </div>
  );
}
