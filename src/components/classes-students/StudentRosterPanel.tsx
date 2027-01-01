import { Pencil, Plus, Trash2, UserPlus } from 'lucide-react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import type { ClassRoom, Student } from '../../types/pai';
import type { StudentDraft } from './useStudentManager';

interface StudentRosterPanelProps {
  activeClass: ClassRoom;
  bulkText: string;
  classStudents: Student[];
  defaultGender: 'L' | 'P';
  deletingStudentId: string | null;
  editingStudent: Student | null;
  handleAppendDraftRows: (count: number) => void;
  handleDeleteStudent: (s: Student) => void;
  handleOpenAddStudents: () => void;
  handleParsePasteToBoxes: () => void;
  handleRemoveDraftRow: (rowId: string) => void;
  handleSaveEditStudent: (e: FormEvent) => void;
  handleSaveStudentDrafts: (e: FormEvent) => void;
  handleUpdateDraft: (rowId: string, field: 'nis' | 'name' | 'gender', value: string) => void;
  inputMode: 'grid' | 'paste';
  savingStudents: boolean;
  setBulkText: Dispatch<SetStateAction<string>>;
  setDefaultGender: Dispatch<SetStateAction<'L' | 'P'>>;
  setEditingStudent: Dispatch<SetStateAction<Student | null>>;
  setInputMode: Dispatch<SetStateAction<'grid' | 'paste'>>;
  setShowAddStudents: Dispatch<SetStateAction<boolean>>;
  setStuGender: Dispatch<SetStateAction<'L' | 'P'>>;
  setStuName: Dispatch<SetStateAction<string>>;
  setStuNis: Dispatch<SetStateAction<string>>;
  showAddStudents: boolean;
  startEditStudent: (s: Student) => void;
  stuGender: 'L' | 'P';
  stuName: string;
  stuNis: string;
  studentDrafts: StudentDraft[];
}

export function StudentRosterPanel({
  activeClass,
  bulkText,
  classStudents,
  defaultGender,
  deletingStudentId,
  editingStudent,
  handleAppendDraftRows,
  handleDeleteStudent,
  handleOpenAddStudents,
  handleParsePasteToBoxes,
  handleRemoveDraftRow,
  handleSaveEditStudent,
  handleSaveStudentDrafts,
  handleUpdateDraft,
  inputMode,
  savingStudents,
  setBulkText,
  setDefaultGender,
  setEditingStudent,
  setInputMode,
  setShowAddStudents,
  setStuGender,
  setStuName,
  setStuNis,
  showAddStudents,
  startEditStudent,
  stuGender,
  stuName,
  stuNis,
  studentDrafts,
}: StudentRosterPanelProps) {
  return (
    <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Daftar Siswa Kelas {activeClass.name}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {classStudents.length} siswa · Tahun Ajaran {activeClass.academicYear}
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenAddStudents}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Tambah Data Siswa</span>
        </button>
      </div>

      {showAddStudents && (
        <div className="p-5 bg-slate-50 border-b border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-xs font-semibold text-slate-900">
                Input Data Siswa Kelas {activeClass.name}
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Isi NIS, Nama Siswa, dan Jenis Kelamin pada kotak terpisah masing-masing.
              </p>
            </div>
            <div className="inline-flex p-1 bg-slate-200/80 rounded-lg self-start">
              <button
                type="button"
                onClick={() => setInputMode('grid')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  inputMode === 'grid'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Isi per Kotak
              </button>
              <button
                type="button"
                onClick={() => setInputMode('paste')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  inputMode === 'paste'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tempel dari Excel
              </button>
            </div>
          </div>

          {inputMode === 'paste' ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-600">
                Tempel daftar dari Excel/Word (1 baris = 1 siswa), lalu klik{' '}
                <span className="font-semibold">Pisahkan ke Kotak</span> untuk memeriksa hasil pemisahan NIS, Nama Siswa, dan Jenis Kelamin.
              </p>
              <textarea
                rows={4}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={`2607001\tAhmad Fauzan\tL\n2607002, Aisyah Putri, P`}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-700">
                  <span>Jenis kelamin bawaan jika kosong:</span>
                  <select
                    value={defaultGender}
                    onChange={(e) => setDefaultGender(e.target.value as 'L' | 'P')}
                    className="px-2.5 py-1.5 border border-slate-300 rounded-md bg-white text-xs"
                  >
                    <option value="L">Laki-laki (L)</option>
                    <option value="P">Perempuan (P)</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleParsePasteToBoxes}
                  disabled={!bulkText.trim()}
                  className="px-3.5 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  Pisahkan ke Kotak
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveStudentDrafts} className="space-y-3">
              <div className="bg-white border border-slate-300 rounded-lg overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-100/80 text-xs font-semibold text-slate-700 divide-x divide-slate-200">
                      <th className="py-2.5 px-3 w-10 text-center">No</th>
                      <th className="py-2.5 px-3 w-36">NIS</th>
                      <th className="py-2.5 px-3 min-w-[200px]">Nama Lengkap Siswa *</th>
                      <th className="py-2.5 px-3 w-40">Jenis Kelamin *</th>
                      <th className="py-2.5 px-2 w-12 text-center">Hapus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {studentDrafts.map((row, idx) => (
                      <tr key={row.id} className="divide-x divide-slate-200">
                        <td className="p-2 text-center font-mono text-xs text-slate-500 tabular-nums bg-slate-50/50">
                          {idx + 1}
                        </td>
                        <td className="p-1.5">
                          <input
                            type="text"
                            maxLength={30}
                            value={row.nis}
                            onChange={(e) =>
                              handleUpdateDraft(row.id, 'nis', e.target.value)
                            }
                            placeholder="Contoh: 2607001"
                            aria-label={`NIS siswa baris ${idx + 1}`}
                            className="w-full px-2.5 py-1.5 text-sm font-mono border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="text"
                            maxLength={120}
                            value={row.name}
                            onChange={(e) =>
                              handleUpdateDraft(row.id, 'name', e.target.value)
                            }
                            placeholder="Ketik nama lengkap siswa..."
                            aria-label={`Nama siswa baris ${idx + 1}`}
                            className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                          />
                        </td>
                        <td className="p-1.5">
                          <div className="grid grid-cols-2 gap-1">
                            <button
                              type="button"
                              onClick={() => handleUpdateDraft(row.id, 'gender', 'L')}
                              className={`py-1.5 px-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                                row.gender === 'L'
                                  ? 'bg-emerald-700 text-white border-emerald-700'
                                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              Laki-laki
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateDraft(row.id, 'gender', 'P')}
                              className={`py-1.5 px-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                                row.gender === 'P'
                                  ? 'bg-emerald-700 text-white border-emerald-700'
                                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              Perempuan
                            </button>
                          </div>
                        </td>
                        <td className="p-1.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveDraftRow(row.id)}
                            aria-label={`Hapus baris ${idx + 1}`}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAppendDraftRows(1)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah 1 Baris</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAppendDraftRows(5)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah 5 Baris</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddStudents(false)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={
                      savingStudents ||
                      studentDrafts.every((r) => r.name.trim().length === 0)
                    }
                    className="px-4 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                  >
                    {savingStudents ? 'Menyimpan...' : 'Simpan Siswa ke Kelas'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      )}

      {editingStudent && (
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
      )}

      {classStudents.length === 0 ? (
        <div className="p-10 text-center space-y-2">
          <p className="text-sm font-medium text-slate-700">
            Belum ada siswa di kelas {activeClass.name}
          </p>
          <p className="text-xs text-slate-500">
            Klik tombol &ldquo;Tambah Data Siswa&rdquo; di kanan atas untuk mengisi NIS, Nama Siswa, dan Jenis Kelamin.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600 bg-slate-50/80 divide-x divide-slate-200">
                <th className="py-3 px-4 w-14 text-right tabular-nums">No</th>
                <th className="py-3 px-4 w-36">NIS</th>
                <th className="py-3 px-4">Nama Lengkap Siswa</th>
                <th className="py-3 px-4 w-32 text-center">Jenis Kelamin</th>
                <th className="py-3 px-4 w-24 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {classStudents.map((s, idx) => (
                <tr
                  key={s.id}
                  className="hover:bg-slate-50/80 transition-colors divide-x divide-slate-200"
                >
                  <td className="py-2.5 px-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-xs text-slate-700 tabular-nums">
                    {s.nis || '-'}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-900">{s.name}</td>
                  <td className="py-2.5 px-4 text-center text-xs text-slate-700">
                    {s.gender === 'L' ? 'Laki-laki (L)' : 'Perempuan (P)'}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEditStudent(s)}
                        aria-label={`Ubah ${s.name}`}
                        className="p-1.5 text-slate-400 hover:text-slate-700 rounded"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={deletingStudentId === s.id}
                        onClick={() => handleDeleteStudent(s)}
                        aria-label={`Hapus ${s.name}`}
                        className="p-1.5 text-slate-400 hover:text-rose-600 disabled:opacity-40 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
