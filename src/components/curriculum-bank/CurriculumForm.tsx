import { getSubjectTheme } from '../../lib/subjectTheme';
import { subjectUsesPaiElements } from '../../types/pai';
import { PAI_ELEMENTS } from '../../types/pai';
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

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Mata Pelajaran *
          </label>
          {subjects.length <= 4 ? (
            <div className="flex flex-wrap gap-2">
              {subjects.map((subj) => {
                const theme = getSubjectTheme(subj, subjects);
                const selected = subject === subj;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => {
                      setSubject(subj);
                      if (!subjectUsesPaiElements(subj)) {
                        setElementPai('Umum');
                      } else if (elementPai === 'Umum') {
                        setElementPai("Al-Qur'an dan Hadis");
                      }
                    }}
                    className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                      selected ? theme.activeSegment : theme.inactiveSegment
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-xs shrink-0 ${selected ? 'bg-white' : theme.swatchBg}`}
                      aria-hidden="true"
                    />
                    <span>{subj}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <select
              value={subject}
              onChange={(e) => {
                const nextSubj = e.target.value;
                setSubject(nextSubj);
                if (!subjectUsesPaiElements(nextSubj)) {
                  setElementPai('Umum');
                } else if (elementPai === 'Umum') {
                  setElementPai("Al-Qur'an dan Hadis");
                }
              }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {subjects.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Jenjang Kelas *
          </label>
          <select
            value={gradeLevel}
            onChange={(e) => setGradeLevel(e.target.value as '7' | '8' | '9')}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="7">Kelas VII (7)</option>
            <option value="8">Kelas VIII (8)</option>
            <option value="9">Kelas IX (9)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Semester *
          </label>
          <select
            value={semester}
            onChange={(e) => setSemester(e.target.value as 'Ganjil' | 'Genap')}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="Ganjil">Ganjil</option>
            <option value="Genap">Genap</option>
          </select>
        </div>

        {formUsesElements && (
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Elemen PAI *
            </label>
            <select
              value={elementPai === 'Umum' ? "Al-Qur'an dan Hadis" : elementPai}
              onChange={(e) => setElementPai(e.target.value as ElementPai)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {PAI_ELEMENTS.map((el) => (
                <option key={el} value={el}>
                  {el}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className={formUsesElements ? '' : 'sm:col-span-2'}>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Kode KD / ATP (Opsional)
          </label>
          <input
            type="text"
            maxLength={30}
            value={kdCode}
            onChange={(e) => setKdCode(e.target.value)}
            placeholder="Contoh: 3.1 / 4.1"
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
          />
        </div>

        <div className={formUsesElements ? '' : 'sm:col-span-2'}>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Alokasi Waktu (JP) *
          </label>
          <input
            type="number"
            required
            min={1}
            max={60}
            value={allocationJp}
            onChange={(e) => setAllocationJp(e.target.value)}
            className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            1. Materi Pokok / Judul Bab *
          </label>
          <input
            type="text"
            required
            maxLength={160}
            value={topicTitle}
            onChange={(e) => setTopicTitle(e.target.value)}
            placeholder="Contoh: Hukum Bacaan Mad Thabi'i dan Mad Far'i"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            2. Kompetensi Dasar (KD) / Capaian Pembelajaran *
          </label>
          <textarea
            rows={3}
            required
            maxLength={800}
            value={competencyBasic}
            onChange={(e) => setCompetencyBasic(e.target.value)}
            placeholder="Tuliskan rumusan Kompetensi Dasar (KD) pengetahuan dan keterampilan..."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            3. Indikator Pencapaian Kompetensi (IPK) — pisahkan per baris *
          </label>
          <textarea
            rows={4}
            required
            maxLength={1500}
            value={indicators}
            onChange={(e) => setIndicators(e.target.value)}
            placeholder={
              '3.1.1 Menjelaskan pengertian...\n3.1.2 Mengidentifikasi hukum bacaan...\n4.1.1 Mempraktikkan bacaan dengan tartil...'
            }
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            4. Rincian Sub-Materi / Pokok Bahasan (Opsional)
          </label>
          <textarea
            rows={3}
            maxLength={1500}
            value={subMaterials}
            onChange={(e) => setSubMaterials(e.target.value)}
            placeholder="• Pengertian dan dalil naqli&#10;• Contoh penerapan di kehidupan sehari-hari"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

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
