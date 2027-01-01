import { useState } from 'react';
import type * as React from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { saveModulAjar } from '../../lib/firestoreService';
import { subjectUsesPaiElements } from '../../types/pai';
import type { ElementPai, ModulAjar, TeacherProfile } from '../../types/pai';
import type { ModulFeedback } from './useModulGeneration';

interface UseModulEditorParams {
  uid: string;
  subjects: string[];
  profile: TeacherProfile | null;
  filterSubject: string;
  filterGrade: 'all' | '7' | '8' | '9';
  filterSemester: 'all' | 'Ganjil' | 'Genap';
  setFeedback: Dispatch<SetStateAction<ModulFeedback>>;
  setSelectedId: Dispatch<SetStateAction<string>>;
  onRefreshAll: () => Promise<void>;
}

export function useModulEditor({
  uid,
  subjects,
  profile,
  filterSubject,
  filterGrade,
  filterSemester,
  setFeedback,
  setSelectedId,
  onRefreshAll,
}: UseModulEditorParams) {

// Edit / Create Manual Modal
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

const openManualCreate = () => {
  const subj = filterSubject !== 'all' ? filterSubject : subjects[0] || '';
  const grade = filterGrade !== 'all' ? filterGrade : '7';
  const roman = grade === '7' ? 'VII' : grade === '8' ? 'VIII' : 'IX';
  setEditingModul(null);
  setFormSubject(subj);
  setFormGrade(grade);
  setFormSemester(filterSemester !== 'all' ? filterSemester : profile?.semester || 'Ganjil');
  setFormElement(subjectUsesPaiElements(subj) ? "Al-Qur'an dan Hadis" : 'Umum');
  setFormKdCode('');
  setFormTopicTitle('');
  setFormModuleTitle('');
  setFormPhase(`Fase D (Kelas ${roman})`);
  setFormJp('6');
  setFormMeetings('3');
  setFormKompetensiAwal('');
  setFormProfilPelajar(
    'Beriman, bertakwa kepada Tuhan Yang Maha Esa dan berakhlak mulia; Bernalar kritis; Gotong royong; Mandiri.'
  );
  setFormSaranaPrasarana('Buku Paket, Al-Qur’an / Juz ‘Amma, Papan Tulis, LCD Proyektor, LKPD.');
  setFormTarget(`Peserta didik reguler / tipikal Kelas ${roman} SMP.`);
  setFormModel('Discovery Learning & Cooperative Learning');
  setFormCp('');
  setFormTujuan('');
  setFormPemahaman('');
  setFormPemantik('');
  setFormKegiatan('');
  setFormAsesmen(
    '1. Asesmen Diagnostik (Awal)\n2. Asesmen Formatif (Observasi & LKPD)\n3. Asesmen Sumatif (Akhir Bab)'
  );
  setFormPengayaan(
    'Pengayaan: Pendalaman materi bagi siswa melampaui KKTP.\nRemedial: Bimbingan ulang bagi siswa belum tuntas.'
  );
  setFormRefleksi('Refleksi Guru & Refleksi Peserta Didik di akhir pertemuan.');
  setFormBahanBacaan('');
  setFormGlosarium('');
  setFormDaftarPustaka('Kementerian Pendidikan, Kebudayaan, Riset, dan Teknologi RI.');
  setFormBookId('');
  setFormCurriculumId('');
  setFormPageRange('');
  setShowEditor(true);
};

const openEditModal = (m: ModulAjar) => {
  setEditingModul(m);
  setFormSubject(m.subject);
  setFormGrade(m.gradeLevel);
  setFormSemester(m.semester);
  setFormElement(m.elementPai);
  setFormKdCode(m.kdCode || '');
  setFormTopicTitle(m.topicTitle);
  setFormModuleTitle(m.moduleTitle);
  setFormPhase(m.phase);
  setFormJp(String(m.allocationJp));
  setFormMeetings(String(m.meetingCount));
  setFormKompetensiAwal(m.kompetensiAwal);
  setFormProfilPelajar(m.profilPelajar);
  setFormSaranaPrasarana(m.saranaPrasarana);
  setFormTarget(m.targetPesertaDidik);
  setFormModel(m.modelPembelajaran);
  setFormCp(m.capaianPembelajaran);
  setFormTujuan(m.tujuanPembelajaran);
  setFormPemahaman(m.pemahamanBermakna);
  setFormPemantik(m.pertanyaanPemantik);
  setFormKegiatan(m.kegiatanPembelajaran);
  setFormAsesmen(m.asesmen);
  setFormPengayaan(m.pengayaanRemedial);
  setFormRefleksi(m.refleksi);
  setFormBahanBacaan(m.bahanBacaan);
  setFormGlosarium(m.glosarium);
  setFormDaftarPustaka(m.daftarPustaka);
  setFormBookId(m.bookId || '');
  setFormCurriculumId(m.curriculumItemId || '');
  setFormPageRange(m.pageRange || '');
  setShowEditor(true);
};

const handleSaveEditor = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!formTopicTitle.trim() || saving) return;
  setSaving(true);
  setFeedback(null);
  try {
    const savedId = await saveModulAjar(
      uid,
      {
        subject: formSubject,
        gradeLevel: formGrade,
        semester: formSemester,
        elementPai: subjectUsesPaiElements(formSubject) ? formElement : 'Umum',
        kdCode: formKdCode,
        topicTitle: formTopicTitle,
        moduleTitle: formModuleTitle || `Modul Ajar: ${formTopicTitle}`,
        phase: formPhase || 'Fase D',
        allocationJp: Number(formJp) || 6,
        meetingCount: Number(formMeetings) || 2,
        kompetensiAwal: formKompetensiAwal,
        profilPelajar: formProfilPelajar,
        saranaPrasarana: formSaranaPrasarana,
        targetPesertaDidik: formTarget,
        modelPembelajaran: formModel,
        capaianPembelajaran: formCp,
        tujuanPembelajaran: formTujuan,
        pemahamanBermakna: formPemahaman,
        pertanyaanPemantik: formPemantik,
        kegiatanPembelajaran: formKegiatan,
        asesmen: formAsesmen,
        pengayaanRemedial: formPengayaan,
        refleksi: formRefleksi,
        bahanBacaan: formBahanBacaan,
        glosarium: formGlosarium,
        daftarPustaka: formDaftarPustaka,
        bookId: formBookId,
        curriculumItemId: formCurriculumId,
        pageRange: formPageRange,
      },
      editingModul?.id
    );
    await onRefreshAll();
    setSelectedId(savedId);
    setShowEditor(false);
    setFeedback({
      type: 'success',
      message: editingModul
        ? 'Perubahan Modul Ajar berhasil disimpan.'
        : 'Modul Ajar baru berhasil ditambahkan.',
    });
  } catch (err) {
    setFeedback({
      type: 'error',
      message: err instanceof Error ? err.message : 'Gagal menyimpan Modul Ajar.',
    });
  } finally {
    setSaving(false);
  }
};

return {
  showEditor,
  setShowEditor,
  editingModul,
  saving,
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
  openManualCreate,
  openEditModal,
  handleSaveEditor,
};
}
