import { X } from 'lucide-react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import { PAI_ELEMENTS } from '../../types/pai';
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
          <div className="grid sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Mata Pelajaran *
              </label>
              <select
                value={formSubject}
                onChange={(e) => setFormSubject(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {subjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Kelas *</label>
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
              <label className="block text-xs font-medium text-slate-700 mb-1">Semester *</label>
              <select
                value={formSemester}
                onChange={(e) => setFormSemester(e.target.value as 'Ganjil' | 'Genap')}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>

            {editorUsesElements && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Elemen PAI
                </label>
                <select
                  value={formElement === 'Umum' ? "Al-Qur'an dan Hadis" : formElement}
                  onChange={(e) => setFormElement(e.target.value as ElementPai)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {PAI_ELEMENTS.map((el) => (
                    <option key={el} value={el}>
                      {el}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Kode KD</label>
              <input
                type="text"
                maxLength={30}
                value={formKdCode}
                onChange={(e) => setFormKdCode(e.target.value)}
                placeholder="3.1 / 4.1"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Waktu (Menit) *
              </label>
              <input
                type="number"
                min={10}
                max={240}
                required
                value={formMinutes}
                onChange={(e) => setFormMinutes(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Judul Lembar Kerja (LKPD) *
              </label>
              <input
                type="text"
                required
                maxLength={180}
                value={formLkpdTitle}
                onChange={(e) => setFormLkpdTitle(e.target.value)}
                placeholder="LKPD Bab 1: ..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Materi Pokok *
              </label>
              <input
                type="text"
                required
                maxLength={160}
                value={formTopicTitle}
                onChange={(e) => setFormTopicTitle(e.target.value)}
                placeholder="Judul bab atau materi pokok"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Kompetensi Dasar (KD) *
            </label>
            <textarea
              rows={2}
              required
              maxLength={800}
              value={formCompetencyBasic}
              onChange={(e) => setFormCompetencyBasic(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Indikator Pencapaian Kompetensi (IPK) *
            </label>
            <textarea
              rows={3}
              required
              maxLength={1500}
              value={formIndicators}
              onChange={(e) => setFormIndicators(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tujuan Pembelajaran *
            </label>
            <textarea
              rows={2}
              required
              maxLength={1200}
              value={formObjectives}
              onChange={(e) => setFormObjectives(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Alat &amp; Bahan (Opsional)
              </label>
              <textarea
                rows={3}
                maxLength={600}
                value={formTools}
                onChange={(e) => setFormTools(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Langkah Kerja Siswa *
              </label>
              <textarea
                rows={3}
                required
                maxLength={1800}
                value={formSteps}
                onChange={(e) => setFormSteps(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Aktivitas &amp; Pertanyaan LKPD *
            </label>
            <textarea
              rows={6}
              required
              maxLength={4500}
              value={formActivities}
              onChange={(e) => setFormActivities(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Rubrik &amp; Pedoman Penilaian *
            </label>
            <textarea
              rows={3}
              required
              maxLength={1800}
              value={formRubric}
              onChange={(e) => setFormRubric(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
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
