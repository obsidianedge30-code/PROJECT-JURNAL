import { useState } from 'react';
import type { ElementPai, LkpdWorksheet } from '../../types/pai';

export interface UseLkpdFormStateParams {
  subjects: string[];
}

export function useLkpdFormState({ subjects }: UseLkpdFormStateParams) {
  const [showEditor, setShowEditor] = useState(false);
  const [editingLkpd, setEditingLkpd] = useState<LkpdWorksheet | null>(null);
  const [formSubject, setFormSubject] = useState(subjects[0] || '');
  const [formGrade, setFormGrade] = useState<'7' | '8' | '9'>('7');
  const [formSemester, setFormSemester] = useState<'Ganjil' | 'Genap'>('Ganjil');
  const [formElement, setFormElement] = useState<ElementPai>("Al-Qur'an dan Hadis");
  const [formKdCode, setFormKdCode] = useState('');
  const [formTopicTitle, setFormTopicTitle] = useState('');
  const [formLkpdTitle, setFormLkpdTitle] = useState('');
  const [formCompetencyBasic, setFormCompetencyBasic] = useState('');
  const [formIndicators, setFormIndicators] = useState('');
  const [formObjectives, setFormObjectives] = useState('');
  const [formTools, setFormTools] = useState('');
  const [formSteps, setFormSteps] = useState('');
  const [formActivities, setFormActivities] = useState('');
  const [formRubric, setFormRubric] = useState('');
  const [formMinutes, setFormMinutes] = useState('60');
  const [formBookId, setFormBookId] = useState('');
  const [formCurriculumId, setFormCurriculumId] = useState('');
  const [formPageRange, setFormPageRange] = useState('');

  const [showPickerModal, setShowPickerModal] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [generatingForId, setGeneratingForId] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  return {
    showEditor,
    setShowEditor,
    editingLkpd,
    setEditingLkpd,
    formSubject,
    setFormSubject,
    formGrade,
    setFormGrade,
    formSemester,
    setFormSemester,
    formElement,
    setFormElement,
    formKdCode,
    setFormKdCode,
    formTopicTitle,
    setFormTopicTitle,
    formLkpdTitle,
    setFormLkpdTitle,
    formCompetencyBasic,
    setFormCompetencyBasic,
    formIndicators,
    setFormIndicators,
    formObjectives,
    setFormObjectives,
    formTools,
    setFormTools,
    formSteps,
    setFormSteps,
    formActivities,
    setFormActivities,
    formRubric,
    setFormRubric,
    formMinutes,
    setFormMinutes,
    formBookId,
    setFormBookId,
    formCurriculumId,
    setFormCurriculumId,
    formPageRange,
    setFormPageRange,
    showPickerModal,
    setShowPickerModal,
    pickerSearch,
    setPickerSearch,
    generatingForId,
    setGeneratingForId,
    saving,
    setSaving,
    regenerating,
    setRegenerating,
  };
}
