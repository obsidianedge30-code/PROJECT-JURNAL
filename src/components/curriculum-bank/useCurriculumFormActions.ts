import type { Dispatch, SetStateAction } from 'react';
import { saveCurriculumItem } from '../../lib/firestoreService';
import { subjectUsesPaiElements } from '../../types/pai';
import type { CurriculumItem, ElementPai, TeacherProfile } from '../../types/pai';

interface UseCurriculumFormActionsParams {
  uid: string;
  subjects: string[];
  profile: TeacherProfile | null;
  filterSubject: string;
  filterGrade: 'all' | '7' | '8' | '9';
  filterSemester: 'all' | 'Ganjil' | 'Genap';
  onRefreshAll: () => Promise<void>;
  subject: string;
  gradeLevel: '7' | '8' | '9';
  semester: 'Ganjil' | 'Genap';
  elementPai: ElementPai;
  kdCode: string;
  allocationJp: string;
  topicTitle: string;
  competencyBasic: string;
  indicators: string;
  subMaterials: string;
  editing: CurriculumItem | null;
  setShowForm: Dispatch<SetStateAction<boolean>>;
  setEditing: Dispatch<SetStateAction<CurriculumItem | null>>;
  setSubject: Dispatch<SetStateAction<string>>;
  setGradeLevel: Dispatch<SetStateAction<'7' | '8' | '9'>>;
  setSemester: Dispatch<SetStateAction<'Ganjil' | 'Genap'>>;
  setElementPai: Dispatch<SetStateAction<ElementPai>>;
  setKdCode: Dispatch<SetStateAction<string>>;
  setAllocationJp: Dispatch<SetStateAction<string>>;
  setTopicTitle: Dispatch<SetStateAction<string>>;
  setCompetencyBasic: Dispatch<SetStateAction<string>>;
  setIndicators: Dispatch<SetStateAction<string>>;
  setSubMaterials: Dispatch<SetStateAction<string>>;
  setSaving: Dispatch<SetStateAction<boolean>>;
  setFeedback: Dispatch<SetStateAction<string | null>>;
}

export function useCurriculumFormActions(params: UseCurriculumFormActionsParams) {
  const { uid, subjects, profile, filterSubject, filterGrade, filterSemester, onRefreshAll, subject, gradeLevel, semester, elementPai, kdCode, allocationJp, topicTitle, competencyBasic, indicators, subMaterials, editing, setShowForm, setEditing, setSubject, setGradeLevel, setSemester, setElementPai, setKdCode, setAllocationJp, setTopicTitle, setCompetencyBasic, setIndicators, setSubMaterials, setSaving, setFeedback } = params;
const openNewForm = () => {
  const initialSubj = filterSubject !== 'all' ? filterSubject : subjects[0] || '';
  setEditing(null);
  setSubject(initialSubj);
  setGradeLevel(filterGrade !== 'all' ? filterGrade : '7');
  setSemester(filterSemester !== 'all' ? filterSemester : profile?.semester || 'Ganjil');
  setElementPai(subjectUsesPaiElements(initialSubj) ? "Al-Qur'an dan Hadis" : 'Umum');
  setKdCode('');
  setAllocationJp('6');
  setTopicTitle('');
  setCompetencyBasic('');
  setIndicators('');
  setSubMaterials('');
  setShowForm(true);
};

const openEditForm = (item: CurriculumItem) => {
  setEditing(item);
  setSubject(item.subject || subjects[0] || '');
  setGradeLevel(item.gradeLevel);
  setSemester(item.semester);
  setElementPai(item.elementPai);
  setKdCode(item.kdCode || '');
  setAllocationJp(String(item.allocationJp || 6));
  setTopicTitle(item.topicTitle);
  setCompetencyBasic(item.competencyBasic);
  setIndicators(item.indicators);
  setSubMaterials(item.subMaterials || '');
  setShowForm(true);
};

const handleSave = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!topicTitle.trim() || !competencyBasic.trim() || !indicators.trim()) return;
  const usesElements = subjectUsesPaiElements(subject || subjects[0]);
  setSaving(true);
  setFeedback(null);
  try {
    await saveCurriculumItem(
      uid,
      {
        subject: subject || subjects[0],
        gradeLevel,
        semester,
        elementPai: usesElements
          ? elementPai === 'Umum'
            ? "Al-Qur'an dan Hadis"
            : elementPai
          : 'Umum',
        kdCode: kdCode.trim(),
        topicTitle: topicTitle.trim(),
        competencyBasic: competencyBasic.trim(),
        indicators: indicators.trim(),
        subMaterials: subMaterials.trim(),
        allocationJp: Math.max(1, Math.min(60, Number(allocationJp) || 6)),
      },
      editing?.id
    );
    await onRefreshAll();
    setShowForm(false);
    setFeedback(
      editing
        ? 'Data Materi, KD, dan IPK berhasil diperbarui.'
        : 'Data Materi, KD, dan IPK baru berhasil ditambahkan.'
    );
  } finally {
    setSaving(false);
  }
};

  return {
    openNewForm,
    openEditForm,
    handleSave,
  };
}
