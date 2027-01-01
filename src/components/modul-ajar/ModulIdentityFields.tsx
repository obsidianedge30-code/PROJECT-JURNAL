import type { Dispatch, SetStateAction } from 'react';

interface ModulIdentityFieldsProps {
  formGrade: '7' | '8' | '9';
  formSemester: 'Ganjil' | 'Genap';
  formSubject: string;
  setFormGrade: Dispatch<SetStateAction<'7' | '8' | '9'>>;
  setFormSemester: Dispatch<SetStateAction<'Ganjil' | 'Genap'>>;
  setFormSubject: Dispatch<SetStateAction<string>>;
  subjects: string[];
}

export function ModulIdentityFields({
  formGrade,
  formSemester,
  formSubject,
  setFormGrade,
  setFormSemester,
  setFormSubject,
  subjects,
}: ModulIdentityFieldsProps) {
  return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Mata Pelajaran</label>
          <select
            value={formSubject}
            onChange={(e) => setFormSubject(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            {subjects.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Kelas</label>
          <select
            value={formGrade}
            onChange={(e) => setFormGrade(e.target.value as '7' | '8' | '9')}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="7">Kelas VII (7)</option>
            <option value="8">Kelas VIII (8)</option>
            <option value="9">Kelas IX (9)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Semester</label>
          <select
            value={formSemester}
            onChange={(e) => setFormSemester(e.target.value as 'Ganjil' | 'Genap')}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="Ganjil">Ganjil</option>
            <option value="Genap">Genap</option>
          </select>
        </div>
      </div>
  );
}
