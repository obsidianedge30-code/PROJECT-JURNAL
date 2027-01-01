import type { Dispatch, SetStateAction, FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { StudentDraft } from './useStudentManager';

interface AddStudentsGridFormProps {
  handleAppendDraftRows: (count: number) => void;
  handleRemoveDraftRow: (rowId: string) => void;
  handleSaveStudentDrafts: (e: FormEvent) => void;
  handleUpdateDraft: (rowId: string, field: 'nis' | 'name' | 'gender', value: string) => void;
  savingStudents: boolean;
  setShowAddStudents: Dispatch<SetStateAction<boolean>>;
  studentDrafts: StudentDraft[];
}

export function AddStudentsGridForm({
  handleAppendDraftRows,
  handleRemoveDraftRow,
  handleSaveStudentDrafts,
  handleUpdateDraft,
  savingStudents,
  setShowAddStudents,
  studentDrafts,
}: AddStudentsGridFormProps) {
  return (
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
  );
}
