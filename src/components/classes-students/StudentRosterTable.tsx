import { Pencil, Trash2 } from 'lucide-react';
import type { ClassRoom, Student } from '../../types/pai';

interface StudentRosterTableProps {
  activeClass: ClassRoom;
  classStudents: Student[];
  deletingStudentId: string | null;
  handleDeleteStudent: (s: Student) => void;
  startEditStudent: (s: Student) => void;
}

export function StudentRosterTable({
  activeClass,
  classStudents,
  deletingStudentId,
  handleDeleteStudent,
  startEditStudent,
}: StudentRosterTableProps) {
  return (
    <>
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
    </>
  );
}
