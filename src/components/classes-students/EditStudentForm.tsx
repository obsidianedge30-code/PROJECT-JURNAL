import type { Dispatch, SetStateAction, FormEvent } from 'react';
import type { Student } from '../../types/pai';

interface EditStudentFormProps {
  handleSaveEditStudent: (e: FormEvent) => void;
  savingStudents: boolean;
  setEditingStudent: Dispatch<SetStateAction<Student | null>>;
  setStuGender: Dispatch<SetStateAction<'L' | 'P'>>;
  setStuName: Dispatch<SetStateAction<string>>;
  setStuNis: Dispatch<SetStateAction<string>>;
  stuGender: 'L' | 'P';
  stuName: string;
  stuNis: string;
}

export function EditStudentForm({
  handleSaveEditStudent,
  savingStudents,
  setEditingStudent,
  setStuGender,
  setStuName,
  setStuNis,
  stuGender,
  stuName,
  stuNis,
}: EditStudentFormProps) {
  return (
    <form
      onSubmit={handleSaveEditStudent}
      className="p-5 bg-amber-50/60 border-b border-slate-200 space-y-3"
    >
      <div className="text-xs font-semibold text-slate-800">
        Ubah Data Siswa
      </div>
      <div className="grid sm:grid-cols-12 bg-white border border-slate-300 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200 overflow-hidden">
        <div className="sm:col-span-3 p-3">
          <label className="block text-xs font-medium text-slate-600 mb-1">
            NIS
          </label>
          <input
            type="text"
            maxLength={30}
            value={stuNis}
            onChange={(e) => setStuNis(e.target.value)}
            placeholder="Nomor Induk"
            className="w-full px-2.5 py-1.5 text-sm font-mono border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
        <div className="sm:col-span-6 p-3">
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Nama Lengkap Siswa *
          </label>
          <input
            type="text"
            required
            maxLength={120}
            value={stuName}
            onChange={(e) => setStuName(e.target.value)}
            className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
        <div className="sm:col-span-3 p-3">
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Jenis Kelamin
          </label>
          <select
            value={stuGender}
            onChange={(e) => setStuGender(e.target.value as 'L' | 'P')}
            className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            <option value="L">Laki-laki (L)</option>
            <option value="P">Perempuan (P)</option>
          </select>
        </div>
      </div>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setEditingStudent(null)}
          className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={savingStudents}
          className="px-4 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
        >
          {savingStudents ? 'Menyimpan...' : 'Simpan Perubahan'}
        </button>
      </div>
    </form>
  );
}
