import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { X } from 'lucide-react';
import { PAI_ELEMENTS, subjectUsesPaiElements } from '../../types/pai';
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mata Pelajaran</label>
              <select
                value={formSubject}
                onChange={(e) => setFormSubject(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {subjects.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Kelas</label>
              <select
                value={formGrade}
                onChange={(e) => setFormGrade(e.target.value as '7' | '8' | '9')}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="7">Kelas VII (7)</option>
                <option value="8">Kelas VIII (8)</option>
                <option value="9">Kelas IX (9)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Semester</label>
              <select
                value={formSemester}
                onChange={(e) => setFormSemester(e.target.value as 'Ganjil' | 'Genap')}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Kode Bab</label>
              <input
                type="text"
                value={formKdCode}
                onChange={(e) => setFormKdCode(e.target.value)}
                placeholder="Bab 1"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Judul Materi Pokok *</label>
              <input
                type="text"
                required
                value={formTopicTitle}
                onChange={(e) => setFormTopicTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">JP / Pertemuan</label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={formJp}
                  onChange={(e) => setFormJp(e.target.value)}
                  title="Total JP"
                  className="w-1/2 px-2 py-2 text-xs border border-slate-300 rounded-lg font-mono"
                />
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={formMeetings}
                  onChange={(e) => setFormMeetings(e.target.value)}
                  title="Jumlah Pertemuan"
                  className="w-1/2 px-2 py-2 text-xs border border-slate-300 rounded-lg font-mono"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Judul Modul Ajar</label>
              <input
                type="text"
                value={formModuleTitle}
                onChange={(e) => setFormModuleTitle(e.target.value)}
                placeholder="Modul Ajar Bab 1: ..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            {subjectUsesPaiElements(formSubject) && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Elemen PAI</label>
                <select
                  value={formElement}
                  onChange={(e) => setFormElement(e.target.value as ElementPai)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {PAI_ELEMENTS.map((el) => (
                    <option key={el} value={el}>{el}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Kompetensi Awal</label>
            <textarea
              rows={2}
              value={formKompetensiAwal}
              onChange={(e) => setFormKompetensiAwal(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Profil Pelajar Pancasila &amp; PPRA</label>
              <textarea
                rows={2}
                value={formProfilPelajar}
                onChange={(e) => setFormProfilPelajar(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Sarana &amp; Prasarana</label>
              <textarea
                rows={2}
                value={formSaranaPrasarana}
                onChange={(e) => setFormSaranaPrasarana(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Capaian Pembelajaran (CP / KD)</label>
              <textarea
                rows={3}
                value={formCp}
                onChange={(e) => setFormCp(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tujuan Pembelajaran</label>
              <textarea
                rows={3}
                value={formTujuan}
                onChange={(e) => setFormTujuan(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Pemahaman Bermakna</label>
              <textarea
                rows={2}
                value={formPemahaman}
                onChange={(e) => setFormPemahaman(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Pertanyaan Pemantik</label>
              <textarea
                rows={2}
                value={formPemantik}
                onChange={(e) => setFormPemantik(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Kegiatan Pembelajaran (Per Pertemuan)
            </label>
            <textarea
              rows={6}
              value={formKegiatan}
              onChange={(e) => setFormKegiatan(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-sans"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Asesmen</label>
              <textarea
                rows={3}
                value={formAsesmen}
                onChange={(e) => setFormAsesmen(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Pengayaan &amp; Remedial</label>
              <textarea
                rows={3}
                value={formPengayaan}
                onChange={(e) => setFormPengayaan(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Refleksi</label>
              <textarea
                rows={3}
                value={formRefleksi}
                onChange={(e) => setFormRefleksi(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Bahan Bacaan</label>
              <textarea
                rows={3}
                value={formBahanBacaan}
                onChange={(e) => setFormBahanBacaan(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Glosarium</label>
              <textarea
                rows={3}
                value={formGlosarium}
                onChange={(e) => setFormGlosarium(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Daftar Pustaka</label>
            <textarea
              rows={2}
              value={formDaftarPustaka}
              onChange={(e) => setFormDaftarPustaka(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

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
