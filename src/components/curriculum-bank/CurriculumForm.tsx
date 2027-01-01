import type { Dispatch, FormEvent, SetStateAction } from 'react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import type { CurriculumItem, ElementPai } from '../../types/pai';

interface CurriculumFormProps {
  allocationJp: string;
  competencyBasic: string;
  editing: CurriculumItem | null;
  elementPai: ElementPai;
  formTheme: SubjectTheme;
  formUsesElements: boolean;
  gradeLevel: '7' | '8' | '9';
  handleSave: (e: FormEvent) => void;
  indicators: string;
  kdCode: string;
  saving: boolean;
  semester: 'Ganjil' | 'Genap';
  setAllocationJp: Dispatch<SetStateAction<string>>;
  setCompetencyBasic: Dispatch<SetStateAction<string>>;
  setElementPai: Dispatch<SetStateAction<ElementPai>>;
  setGradeLevel: Dispatch<SetStateAction<'7' | '8' | '9'>>;
  setIndicators: Dispatch<SetStateAction<string>>;
  setKdCode: Dispatch<SetStateAction<string>>;
  setSemester: Dispatch<SetStateAction<'Ganjil' | 'Genap'>>;
  setShowForm: Dispatch<SetStateAction<boolean>>;
  setSubMaterials: Dispatch<SetStateAction<string>>;
  setSubject: Dispatch<SetStateAction<string>>;
  setTopicTitle: Dispatch<SetStateAction<string>>;
  subMaterials: string;
  subject: string;
  subjects: string[];
  topicTitle: string;
}

import { CurriculumIdentityFields } from './CurriculumIdentityFields';
import { CurriculumTextFields } from './CurriculumTextFields';

export function CurriculumForm({
  allocationJp,
  competencyBasic,
  editing,
  elementPai,
  formTheme,
  formUsesElements,
  gradeLevel,
  handleSave,
  indicators,
  kdCode,
  saving,
  semester,
  setAllocationJp,
  setCompetencyBasic,
  setElementPai,
  setGradeLevel,
  setIndicators,
  setKdCode,
  setSemester,
  setShowForm,
  setSubMaterials,
  setSubject,
  setTopicTitle,
  subMaterials,
  subject,
  subjects,
  topicTitle,
}: CurriculumFormProps) {
  return (
    <form
      onSubmit={handleSave}
      className={`bg-white border rounded-xl p-6 space-y-5 no-print ${formTheme.borderTint}`}
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h3 className={`text-base font-semibold ${formTheme.textAccent}`}>
          {editing ? 'Ubah Materi, KD & IPK' : 'Tambah Materi, KD & IPK Baru'}
        </h3>
        <button
          type="button"
          onClick={() => setShowForm(false)}
          className="text-xs text-slate-500 hover:text-slate-900"
        >
          Tutup
        </button>
      </div>

      <CurriculumIdentityFields
        allocationJp={allocationJp}
        elementPai={elementPai}
        formUsesElements={formUsesElements}
        gradeLevel={gradeLevel}
        kdCode={kdCode}
        semester={semester}
        setAllocationJp={setAllocationJp}
        setElementPai={setElementPai}
        setGradeLevel={setGradeLevel}
        setKdCode={setKdCode}
        setSemester={setSemester}
        setSubject={setSubject}
        subject={subject}
        subjects={subjects}
      />

      <CurriculumTextFields
        competencyBasic={competencyBasic}
        indicators={indicators}
        setCompetencyBasic={setCompetencyBasic}
        setIndicators={setIndicators}
        setSubMaterials={setSubMaterials}
        setTopicTitle={setTopicTitle}
        subMaterials={subMaterials}
        topicTitle={topicTitle}
      />

      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={() => setShowForm(false)}
          className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={saving}
          className={`px-4 py-2 text-sm font-medium disabled:opacity-60 rounded-lg transition-colors ${formTheme.solidButton}`}
        >
          {saving ? 'Menyimpan...' : 'Simpan Perangkat'}
        </button>
      </div>
    </form>
  );
}
