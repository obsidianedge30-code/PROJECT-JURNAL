import type { Dispatch, SetStateAction } from 'react';
import { subjectUsesPaiElements } from '../../types/pai';
import type { ClassRoom, ElementPai } from '../../types/pai';

interface JournalHeaderFieldsProps {
  classes: ClassRoom[];
  jClassId: string;
  jDate: string;
  jSubject: string;
  setJChapterId: Dispatch<SetStateAction<string>>;
  setJClassId: Dispatch<SetStateAction<string>>;
  setJDate: Dispatch<SetStateAction<string>>;
  setJElementPai: Dispatch<SetStateAction<ElementPai>>;
  setJSubIdx: Dispatch<SetStateAction<number | null>>;
  setJSubject: Dispatch<SetStateAction<string>>;
  subjects: string[];
}

export function JournalHeaderFields({
  classes,
  jClassId,
  jDate,
  jSubject,
  setJChapterId,
  setJClassId,
  setJDate,
  setJElementPai,
  setJSubIdx,
  setJSubject,
  subjects,
}: JournalHeaderFieldsProps) {
  return (
    <div className="grid sm:grid-cols-4 gap-3">
      <div className="sm:col-span-2">
        <label className="block text-xs font-medium text-slate-700 mb-1">
          Mata Pelajaran
        </label>
        <select
          value={jSubject}
          onChange={(e) => {
            const nextSubj = e.target.value;
            setJSubject(nextSubj);
            setJChapterId('');
            setJSubIdx(null);
            setJElementPai(
              subjectUsesPaiElements(nextSubj) ? "Al-Qur'an dan Hadis" : 'Umum'
            );
          }}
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
          value={jClassId}
          onChange={(e) => {
            setJClassId(e.target.value);
            setJChapterId('');
            setJSubIdx(null);
          }}
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
        >
          {classes.map((c) => (
            <option key={c.id} value={c.id}>Kelas {c.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal</label>
        <input
          type="date"
          required
          value={jDate}
          onChange={(e) => setJDate(e.target.value)}
          className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
        />
      </div>
    </div>
  );
}
