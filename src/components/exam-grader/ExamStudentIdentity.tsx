import type { Dispatch, SetStateAction } from 'react';
import type { Student } from '../../types/pai';

interface ExamStudentIdentityProps {
  classId: string;
  classStudents: Student[];
  setStudentId: Dispatch<SetStateAction<string>>;
  setStudentName: Dispatch<SetStateAction<string>>;
  studentId: string;
  studentName: string;
}

export function ExamStudentIdentity({
  classId,
  classStudents,
  setStudentId,
  setStudentName,
  studentId,
  studentName,
}: ExamStudentIdentityProps) {
  return (
    <>
{/* Identitas Siswa */}
<div className="grid sm:grid-cols-2 gap-3">
  <div>
    <label className="block text-xs font-medium text-slate-700 mb-1">
      Cocokkan dari Daftar Siswa Kelas
    </label>
    <select
      value={studentId}
      onChange={(e) => {
        const nextId = e.target.value;
        setStudentId(nextId);
        const found = classStudents.find((s) => s.id === nextId);
        if (found) setStudentName(found.name);
      }}
      disabled={!classId || classStudents.length === 0}
      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-50"
    >
      <option value="">
        {!classId
          ? '-- Pilih Kelas dahulu (opsional) --'
          : classStudents.length === 0
            ? 'Belum ada siswa di kelas ini'
            : '-- Pilih Nama Siswa --'}
      </option>
      {classStudents.map((s) => (
        <option key={s.id} value={s.id}>
          {s.name}
        </option>
      ))}
    </select>
  </div>

  <div>
    <label className="block text-xs font-medium text-slate-700 mb-1">
      Nama Siswa (Terbaca / Manual) *
    </label>
    <input
      type="text"
      maxLength={80}
      value={studentName}
      onChange={(e) => setStudentName(e.target.value)}
      placeholder="Nama siswa yang mengerjakan"
      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
    />
  </div>
</div>
    </>
  );
}
