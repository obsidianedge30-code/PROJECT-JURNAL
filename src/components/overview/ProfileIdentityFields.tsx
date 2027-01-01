import type { Dispatch, SetStateAction } from 'react';

interface ProfileIdentityFieldsProps {
  academicYear: string;
  kktp: string;
  name: string;
  nip: string;
  schoolName: string;
  semester: 'Ganjil' | 'Genap';
  setAcademicYear: Dispatch<SetStateAction<string>>;
  setKktp: Dispatch<SetStateAction<string>>;
  setName: Dispatch<SetStateAction<string>>;
  setNip: Dispatch<SetStateAction<string>>;
  setSchoolName: Dispatch<SetStateAction<string>>;
  setSemester: Dispatch<SetStateAction<'Ganjil' | 'Genap'>>;
}

export function ProfileIdentityFields({
  academicYear,
  kktp,
  name,
  nip,
  schoolName,
  semester,
  setAcademicYear,
  setKktp,
  setName,
  setNip,
  setSchoolName,
  setSemester,
}: ProfileIdentityFieldsProps) {
  return (
  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
    <div>
      <label className="block text-xs font-medium text-slate-700 mb-1.5">
        Nama Lengkap &amp; Gelar *
      </label>
      <input
        type="text"
        required
        maxLength={120}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Contoh: Muhammad Akbar, S.Pd.I."
        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
      />
    </div>
    <div>
      <label className="block text-xs font-medium text-slate-700 mb-1.5">
        NIP / NUPTK (Opsional)
      </label>
      <input
        type="text"
        maxLength={40}
        value={nip}
        onChange={(e) => setNip(e.target.value)}
        placeholder="Contoh: 198905122022211004"
        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
      />
    </div>
    <div>
      <label className="block text-xs font-medium text-slate-700 mb-1.5">
        Nama Sekolah SMP *
      </label>
      <input
        type="text"
        required
        maxLength={160}
        value={schoolName}
        onChange={(e) => setSchoolName(e.target.value)}
        placeholder="Contoh: SMP Negeri 1 Bandung"
        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
      />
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
        Semester Aktif
      </label>
      <select
        value={semester}
        onChange={(e) => setSemester(e.target.value as 'Ganjil' | 'Genap')}
        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
      >
        <option value="Ganjil">Ganjil</option>
        <option value="Genap">Genap</option>
      </select>
    </div>
    <div>
      <label className="block text-xs font-medium text-slate-700 mb-1.5">
        KKTP / Batas Ketuntasan (0–100)
      </label>
      <input
        type="number"
        min={0}
        max={100}
        required
        value={kktp}
        onChange={(e) => setKktp(e.target.value)}
        className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
      />
    </div>
  </div>
  );
}
