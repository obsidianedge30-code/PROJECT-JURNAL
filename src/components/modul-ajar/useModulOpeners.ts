import { subjectUsesPaiElements } from '../../types/pai';
import type { ModulAjar, TeacherProfile } from '../../types/pai';
import type { useModulFormState } from './useModulFormState';

export interface UseModulOpenersParams {
  form: ReturnType<typeof useModulFormState>;
  subjects: string[];
  profile: TeacherProfile | null;
  filterSubject: string;
  filterGrade: 'all' | '7' | '8' | '9';
  filterSemester: 'all' | 'Ganjil' | 'Genap';
}

export function useModulOpeners(params: UseModulOpenersParams) {
  const { form, subjects, profile, filterSubject, filterGrade, filterSemester } = params;
  const {
    setShowEditor,
    setEditingModul,
    setFormSubject,
    setFormGrade,
    setFormSemester,
    setFormElement,
    setFormKdCode,
    setFormTopicTitle,
    setFormModuleTitle,
    setFormPhase,
    setFormJp,
    setFormMeetings,
    setFormKompetensiAwal,
    setFormProfilPelajar,
    setFormSaranaPrasarana,
    setFormTarget,
    setFormModel,
    setFormCp,
    setFormTujuan,
    setFormPemahaman,
    setFormPemantik,
    setFormKegiatan,
    setFormAsesmen,
    setFormPengayaan,
    setFormRefleksi,
    setFormBahanBacaan,
    setFormGlosarium,
    setFormDaftarPustaka,
    setFormBookId,
    setFormCurriculumId,
    setFormPageRange,
  } = form;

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

  return { openEditModal, openManualCreate };
}
