import type { Dispatch, FormEvent, SetStateAction } from 'react';
import type { ClassRoom } from '../../types/pai';

interface ClassFormProps {
  academicYear: string;
  className: string;
  editingClass: ClassRoom | null;
  gradeLevel: '7' | '8' | '9';
  handleSaveClass: (e: FormEvent) => void;
  homeroomTeacher: string;
  savingClass: boolean;
  setAcademicYear: Dispatch<SetStateAction<string>>;
  setClassName: Dispatch<SetStateAction<string>>;
  setGradeLevel: Dispatch<SetStateAction<'7' | '8' | '9'>>;
  setHomeroomTeacher: Dispatch<SetStateAction<string>>;
  setShowClassForm: Dispatch<SetStateAction<boolean>>;
}

export function ClassForm({
  academicYear,
  className,
  editingClass,
  gradeLevel,
  handleSaveClass,
  homeroomTeacher,
  savingClass,
  setAcademicYear,
  setClassName,
  setGradeLevel,
  setHomeroomTeacher,
  setShowClassForm,
}: ClassFormProps) {
  return (
    <form
      onSubmit={handleSaveClass}
      className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
    >
      <h3 className="text-base font-semibold text-slate-900">
        {editingClass ? `Ubah Data Kelas ${editingClass.name}` : 'Tambah Kelas Baru'}
      </h3>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Nama Kelas *
          </label>
          <input
            type="text"
            required
            maxLength={40}
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="Contoh: VII-A"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Tingkat / Jenjang
          </label>
          <select
            value={gradeLevel}
            onChange={(e) => setGradeLevel(e.target.value as '7' | '8' | '9')}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            <option value="7">Kelas VII (7)</option>
            <option value="8">Kelas VIII (8)</option>
            <option value="9">Kelas IX (9)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Tahun Ajaran
          </label>
          <input
            type="text"
            required
            maxLength={20}
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            placeholder="2026/2027"
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Wali Kelas (Opsional)
          </label>
          <input
            type="text"
            maxLength={120}
            value={homeroomTeacher}
            onChange={(e) => setHomeroomTeacher(e.target.value)}
            placeholder="Nama wali kelas"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
      </div>
      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={() => setShowClassForm(false)}
          className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={savingClass}
          className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors"
        >
          {savingClass ? 'Menyimpan...' : 'Simpan Kelas'}
        </button>
      </div>
    </form>
  );
}
