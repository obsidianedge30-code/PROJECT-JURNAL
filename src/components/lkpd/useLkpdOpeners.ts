import { subjectUsesPaiElements } from '../../types/pai';
import type { LkpdWorksheet, TeacherProfile } from '../../types/pai';
import type { useLkpdFormState } from './useLkpdFormState';

export interface UseLkpdOpenersParams {
  form: ReturnType<typeof useLkpdFormState>;
  subjects: string[];
  profile: TeacherProfile | null;
  filterSubject: string;
  filterGrade: 'all' | '7' | '8' | '9';
  filterSemester: 'all' | 'Ganjil' | 'Genap';
}

export function useLkpdOpeners(params: UseLkpdOpenersParams) {
  const { form, subjects, profile, filterSubject, filterGrade, filterSemester } = params;
  const {
    setShowEditor,
    setEditingLkpd,
    setFormSubject,
    setFormGrade,
    setFormSemester,
    setFormElement,
    setFormKdCode,
    setFormTopicTitle,
    setFormLkpdTitle,
    setFormCompetencyBasic,
    setFormIndicators,
    setFormObjectives,
    setFormTools,
    setFormSteps,
    setFormActivities,
    setFormRubric,
    setFormMinutes,
    setFormBookId,
    setFormCurriculumId,
    setFormPageRange,
  } = form;

  const openManualCreate = () => {
    const subj = filterSubject !== 'all' ? filterSubject : subjects[0] || '';
    setEditingLkpd(null);
    setFormSubject(subj);
    setFormGrade(filterGrade !== 'all' ? filterGrade : '7');
    setFormSemester(filterSemester !== 'all' ? filterSemester : profile?.semester || 'Ganjil');
    setFormElement(subjectUsesPaiElements(subj) ? "Al-Qur'an dan Hadis" : 'Umum');
    setFormKdCode('');
    setFormTopicTitle('');
    setFormLkpdTitle('');
    setFormCompetencyBasic('');
    setFormIndicators('');
    setFormObjectives('');
    setFormTools('1. Buku Ajar & Al-Qur’an\n2. Alat tulis');
    setFormSteps(
      '1. Bacalah basmalah dan tujuan pembelajaran dengan cermat.\n2. Pelajari ringkasan materi pada buku ajar.\n3. Kerjakan seluruh tugas dan pertanyaan di bawah ini dengan teliti.'
    );
    setFormActivities('');
    setFormRubric(
      '• Ketepatan konsep & isi jawaban (40%)\n• Kelengkapan uraian & analisis (35%)\n• Kerapian & sikap kerja (25%)'
    );
    setFormMinutes('60');
    setFormBookId('');
    setFormCurriculumId('');
    setFormPageRange('');
    setShowEditor(true);
  };

  const openEditModal = (item: LkpdWorksheet) => {
    setEditingLkpd(item);
    setFormSubject(item.subject);
    setFormGrade(item.gradeLevel);
    setFormSemester(item.semester);
    setFormElement(item.elementPai);
    setFormKdCode(item.kdCode || '');
    setFormTopicTitle(item.topicTitle);
    setFormLkpdTitle(item.lkpdTitle);
    setFormCompetencyBasic(item.competencyBasic);
    setFormIndicators(item.indicators);
    setFormObjectives(item.learningObjectives);
    setFormTools(item.toolsAndMaterials || '');
    setFormSteps(item.workSteps);
    setFormActivities(item.activitiesAndQuestions);
    setFormRubric(item.assessmentRubric);
    setFormMinutes(String(item.estimatedMinutes || 60));
    setFormBookId(item.bookId || '');
    setFormCurriculumId(item.curriculumItemId || '');
    setFormPageRange(item.pageRange || '');
    setShowEditor(true);
  };

  return { openEditModal, openManualCreate };
}
