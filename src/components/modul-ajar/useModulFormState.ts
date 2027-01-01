import { useState } from 'react';
import type { ElementPai, ModulAjar } from '../../types/pai';

export function useModulFormState(subjects: string[]) {
  const [showEditor, setShowEditor] = useState(false);
  const [editingModul, setEditingModul] = useState<ModulAjar | null>(null);
  const [formSubject, setFormSubject] = useState(subjects[0] || '');
  const [formGrade, setFormGrade] = useState<'7' | '8' | '9'>('7');
  const [formSemester, setFormSemester] = useState<'Ganjil' | 'Genap'>('Ganjil');
  const [formElement, setFormElement] = useState<ElementPai>("Al-Qur'an dan Hadis");
  const [formKdCode, setFormKdCode] = useState('');
  const [formTopicTitle, setFormTopicTitle] = useState('');
  const [formModuleTitle, setFormModuleTitle] = useState('');
  const [formPhase, setFormPhase] = useState('Fase D (Kelas VII)');
  const [formJp, setFormJp] = useState('6');
  const [formMeetings, setFormMeetings] = useState('3');
  const [formKompetensiAwal, setFormKompetensiAwal] = useState('');
  const [formProfilPelajar, setFormProfilPelajar] = useState('');
  const [formSaranaPrasarana, setFormSaranaPrasarana] = useState('');
  const [formTarget, setFormTarget] = useState('');
  const [formModel, setFormModel] = useState('');
  const [formCp, setFormCp] = useState('');
  const [formTujuan, setFormTujuan] = useState('');
  const [formPemahaman, setFormPemahaman] = useState('');
  const [formPemantik, setFormPemantik] = useState('');
  const [formKegiatan, setFormKegiatan] = useState('');
  const [formAsesmen, setFormAsesmen] = useState('');
  const [formPengayaan, setFormPengayaan] = useState('');
  const [formRefleksi, setFormRefleksi] = useState('');
  const [formBahanBacaan, setFormBahanBacaan] = useState('');
  const [formGlosarium, setFormGlosarium] = useState('');
  const [formDaftarPustaka, setFormDaftarPustaka] = useState('');
  const [formBookId, setFormBookId] = useState('');
  const [formCurriculumId, setFormCurriculumId] = useState('');
  const [formPageRange, setFormPageRange] = useState('');

  const [saving, setSaving] = useState(false);

  return {
    showEditor,
    setShowEditor,
    editingModul,
    setEditingModul,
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
    formModuleTitle,
    setFormModuleTitle,
    formPhase,
    setFormPhase,
    formJp,
    setFormJp,
    formMeetings,
    setFormMeetings,
    formKompetensiAwal,
    setFormKompetensiAwal,
    formProfilPelajar,
    setFormProfilPelajar,
    formSaranaPrasarana,
    setFormSaranaPrasarana,
    formTarget,
    setFormTarget,
    formModel,
    setFormModel,
    formCp,
    setFormCp,
    formTujuan,
    setFormTujuan,
    formPemahaman,
    setFormPemahaman,
    formPemantik,
    setFormPemantik,
    formKegiatan,
    setFormKegiatan,
    formAsesmen,
    setFormAsesmen,
    formPengayaan,
    setFormPengayaan,
    formRefleksi,
    setFormRefleksi,
    formBahanBacaan,
    setFormBahanBacaan,
    formGlosarium,
    setFormGlosarium,
    formDaftarPustaka,
    setFormDaftarPustaka,
    formBookId,
    setFormBookId,
    formCurriculumId,
    setFormCurriculumId,
    formPageRange,
    setFormPageRange,
    saving,
    setSaving,
  };
}
