import type { Dispatch, SetStateAction } from 'react';
import type { ClassRoom } from '../../types/pai';

interface ExamSetupPanelProps {
  classId: string;
  classes: ClassRoom[];
  date: string;
  examTitle: string;
  onSelectClass: (classId: string) => void;
  setClassId: Dispatch<SetStateAction<string>>;
  setDate: Dispatch<SetStateAction<string>>;
  setExamTitle: Dispatch<SetStateAction<string>>;
  setStudentId: Dispatch<SetStateAction<string>>;
}

export function ExamSetupPanel({
  classId,
  classes,
  date,
  examTitle,
  onSelectClass,
  setClassId,
  setDate,
  setExamTitle,
  setStudentId,
}: ExamSetupPanelProps) {
  return (
    <>
    <div className="border-b border-slate-100 pb-3">
      <h3 className="text-sm font-bold text-slate-900">1. Aturan Nilai, Kunci Master &amp; Foto</h3>
      <p className="text-xs text-slate-500 mt-0.5">
        Unggah kunci jawaban &amp; atur KKM satu kali, lalu periksa lembar tiap siswa secara berurutan.
      </p>
    </div>

    <div className="grid sm:grid-cols-2 gap-3">
      <div className="sm:col-span-2">
        <label className="block text-xs font-medium text-slate-700 mb-1">Judul Ulangan *</label>
        <input
          type="text"
          maxLength={140}
          value={examTitle}
          onChange={(e) => setExamTitle(e.target.value)}
          placeholder="Mis. Ulangan Harian Bab 1"
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">Kelas (Opsional)</label>
        <select
          value={classId}
          onChange={(e) => {
            setClassId(e.target.value);
            setStudentId('');
            if (e.target.value) onSelectClass(e.target.value);
          }}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="">-- Pilih Kelas --</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              Kelas {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal</label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
        />
      </div>
    </div>
    </>
  );
}
