import type { Dispatch, FormEvent, SetStateAction } from 'react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import { ASSESSMENT_CATEGORIES, PAI_ELEMENTS, type AssessmentCategory, type ClassRoom, type ElementPai } from '../../types/pai';

interface AssessmentFormProps {
  activeClass: ClassRoom;
  activeSubject: string;
  category: AssessmentCategory;
  creatingAssessment: boolean;
  date: string;
  elementPai: ElementPai;
  handleCreateAssessment: (e: FormEvent) => void;
  setCategory: Dispatch<SetStateAction<AssessmentCategory>>;
  setDate: Dispatch<SetStateAction<string>>;
  setElementPai: Dispatch<SetStateAction<ElementPai>>;
  setShowAddForm: Dispatch<SetStateAction<boolean>>;
  setTitle: Dispatch<SetStateAction<string>>;
  setWeight: Dispatch<SetStateAction<string>>;
  showPaiElements: boolean;
  subjectTheme: SubjectTheme;
  title: string;
  weight: string;
}

export function AssessmentForm({
  activeClass,
  activeSubject,
  category,
  creatingAssessment,
  date,
  elementPai,
  handleCreateAssessment,
  setCategory,
  setDate,
  setElementPai,
  setShowAddForm,
  setTitle,
  setWeight,
  showPaiElements,
  subjectTheme,
  title,
  weight,
}: AssessmentFormProps) {
  return (
    <form
      onSubmit={handleCreateAssessment}
      className={`bg-white border rounded-xl p-6 space-y-4 ${subjectTheme.borderTint}`}
    >
      <h3 className={`text-base font-semibold ${subjectTheme.textAccent}`}>
        Tambah Komponen Penilaian · Kelas {activeClass.name} · {activeSubject}
      </h3>
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className={showPaiElements ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Judul Penilaian *
          </label>
          <input
            type="text"
            required
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              showPaiElements
                ? 'Mis. Praktik Wudu & Salat / Sumatif Bab 1'
                : 'Mis. Setoran Hafalan Juz 30 / Evaluasi Tajwid'
            }
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">Kategori</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as AssessmentCategory)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {ASSESSMENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
        {showPaiElements && (
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Elemen PAI</label>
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
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Bobot (%) &amp; Tanggal
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              max={100}
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="w-20 px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
            />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="flex-1 px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>
        </div>
      </div>
      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={() => setShowAddForm(false)}
          className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={creatingAssessment}
          className={`px-4 py-2 text-sm font-medium disabled:opacity-60 rounded-lg transition-colors ${subjectTheme.solidButton}`}
        >
          {creatingAssessment ? 'Menyimpan...' : 'Buat Kolom Penilaian'}
        </button>
      </div>
    </form>
  );
}
