import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { X } from 'lucide-react';
import type { ElementPai, ModulAjar } from '../../types/pai';

interface ModulEditorModalProps {
  editingModul: ModulAjar | null;
  formAsesmen: string;
  formBahanBacaan: string;
  formCp: string;
  formDaftarPustaka: string;
  formElement: ElementPai;
  formGlosarium: string;
  formGrade: '7' | '8' | '9';
  formJp: string;
  formKdCode: string;
  formKegiatan: string;
  formKompetensiAwal: string;
  formMeetings: string;
  formModuleTitle: string;
  formPemahaman: string;
  formPemantik: string;
  formPengayaan: string;
  formProfilPelajar: string;
  formRefleksi: string;
  formSaranaPrasarana: string;
  formSemester: 'Ganjil' | 'Genap';
  formSubject: string;
  formTopicTitle: string;
  formTujuan: string;
  handleSaveEditor: (e: FormEvent) => void;
  saving: boolean;
  setFormAsesmen: Dispatch<SetStateAction<string>>;
  setFormBahanBacaan: Dispatch<SetStateAction<string>>;
  setFormCp: Dispatch<SetStateAction<string>>;
  setFormDaftarPustaka: Dispatch<SetStateAction<string>>;
  setFormElement: Dispatch<SetStateAction<ElementPai>>;
  setFormGlosarium: Dispatch<SetStateAction<string>>;
  setFormGrade: Dispatch<SetStateAction<'7' | '8' | '9'>>;
  setFormJp: Dispatch<SetStateAction<string>>;
  setFormKdCode: Dispatch<SetStateAction<string>>;
  setFormKegiatan: Dispatch<SetStateAction<string>>;
  setFormKompetensiAwal: Dispatch<SetStateAction<string>>;
  setFormMeetings: Dispatch<SetStateAction<string>>;
  setFormModuleTitle: Dispatch<SetStateAction<string>>;
  setFormPemahaman: Dispatch<SetStateAction<string>>;
  setFormPemantik: Dispatch<SetStateAction<string>>;
  setFormPengayaan: Dispatch<SetStateAction<string>>;
  setFormProfilPelajar: Dispatch<SetStateAction<string>>;
  setFormRefleksi: Dispatch<SetStateAction<string>>;
  setFormSaranaPrasarana: Dispatch<SetStateAction<string>>;
  setFormSemester: Dispatch<SetStateAction<'Ganjil' | 'Genap'>>;
  setFormSubject: Dispatch<SetStateAction<string>>;
  setFormTopicTitle: Dispatch<SetStateAction<string>>;
  setFormTujuan: Dispatch<SetStateAction<string>>;
  setShowEditor: Dispatch<SetStateAction<boolean>>;
  subjects: string[];
}

import { ModulClosingFields } from './ModulClosingFields';
import { ModulIdentityFields } from './ModulIdentityFields';
import { ModulPlanningFields } from './ModulPlanningFields';
import { ModulTitleFields } from './ModulTitleFields';

export function ModulEditorModal({
  editingModul,
  formAsesmen,
  formBahanBacaan,
  formCp,
  formDaftarPustaka,
  formElement,
  formGlosarium,
  formGrade,
  formJp,
  formKdCode,
  formKegiatan,
  formKompetensiAwal,
  formMeetings,
  formModuleTitle,
  formPemahaman,
  formPemantik,
  formPengayaan,
  formProfilPelajar,
  formRefleksi,
  formSaranaPrasarana,
  formSemester,
  formSubject,
  formTopicTitle,
  formTujuan,
  handleSaveEditor,
  saving,
  setFormAsesmen,
  setFormBahanBacaan,
  setFormCp,
  setFormDaftarPustaka,
  setFormElement,
  setFormGlosarium,
  setFormGrade,
  setFormJp,
  setFormKdCode,
  setFormKegiatan,
  setFormKompetensiAwal,
  setFormMeetings,
  setFormModuleTitle,
  setFormPemahaman,
  setFormPemantik,
  setFormPengayaan,
  setFormProfilPelajar,
  setFormRefleksi,
  setFormSaranaPrasarana,
  setFormSemester,
  setFormSubject,
  setFormTopicTitle,
  setFormTujuan,
  setShowEditor,
  subjects,
}: ModulEditorModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">
            {editingModul ? 'Edit Modul Ajar Lengkap' : 'Buat Modul Ajar Baru'}
          </h3>
          <button
            type="button"
            onClick={() => setShowEditor(false)}
            className="p-1.5 text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSaveEditor(e)} className="flex-1 overflow-y-auto p-5 space-y-4">
          <ModulIdentityFields
            formGrade={formGrade}
            formSemester={formSemester}
            formSubject={formSubject}
            setFormGrade={setFormGrade}
            setFormSemester={setFormSemester}
            setFormSubject={setFormSubject}
            subjects={subjects}
          />

          <ModulTitleFields
            formElement={formElement}
            formJp={formJp}
            formKdCode={formKdCode}
            formMeetings={formMeetings}
            formModuleTitle={formModuleTitle}
            formSubject={formSubject}
            formTopicTitle={formTopicTitle}
            setFormElement={setFormElement}
            setFormJp={setFormJp}
            setFormKdCode={setFormKdCode}
            setFormMeetings={setFormMeetings}
            setFormModuleTitle={setFormModuleTitle}
            setFormTopicTitle={setFormTopicTitle}
          />

          <ModulPlanningFields
            formCp={formCp}
            formKompetensiAwal={formKompetensiAwal}
            formPemahaman={formPemahaman}
            formPemantik={formPemantik}
            formProfilPelajar={formProfilPelajar}
            formSaranaPrasarana={formSaranaPrasarana}
            formTujuan={formTujuan}
            setFormCp={setFormCp}
            setFormKompetensiAwal={setFormKompetensiAwal}
            setFormPemahaman={setFormPemahaman}
            setFormPemantik={setFormPemantik}
            setFormProfilPelajar={setFormProfilPelajar}
            setFormSaranaPrasarana={setFormSaranaPrasarana}
            setFormTujuan={setFormTujuan}
          />

          <ModulClosingFields
            formAsesmen={formAsesmen}
            formBahanBacaan={formBahanBacaan}
            formDaftarPustaka={formDaftarPustaka}
            formGlosarium={formGlosarium}
            formKegiatan={formKegiatan}
            formPengayaan={formPengayaan}
            formRefleksi={formRefleksi}
            setFormAsesmen={setFormAsesmen}
            setFormBahanBacaan={setFormBahanBacaan}
            setFormDaftarPustaka={setFormDaftarPustaka}
            setFormGlosarium={setFormGlosarium}
            setFormKegiatan={setFormKegiatan}
            setFormPengayaan={setFormPengayaan}
            setFormRefleksi={setFormRefleksi}
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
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
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : 'Simpan Modul Ajar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
