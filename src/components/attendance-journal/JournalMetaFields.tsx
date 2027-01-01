import type { Dispatch, SetStateAction } from 'react';
import { PAI_ELEMENTS, subjectUsesPaiElements } from '../../types/pai';
import type { ElementPai } from '../../types/pai';

interface JournalMetaFieldsProps {
  jAttendanceSummary: string;
  jElementPai: ElementPai;
  jPeriodRange: string;
  jSubject: string;
  setJAttendanceSummary: Dispatch<SetStateAction<string>>;
  setJElementPai: Dispatch<SetStateAction<ElementPai>>;
  setJPeriodRange: Dispatch<SetStateAction<string>>;
}

export function JournalMetaFields({
  jAttendanceSummary,
  jElementPai,
  jPeriodRange,
  jSubject,
  setJAttendanceSummary,
  setJElementPai,
  setJPeriodRange,
}: JournalMetaFieldsProps) {
  return (
    <div className="grid sm:grid-cols-3 gap-3">
      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">Jam Pelajaran</label>
        <input
          type="text"
          required
          maxLength={30}
          value={jPeriodRange}
          onChange={(e) => setJPeriodRange(e.target.value)}
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
        />
      </div>
      {subjectUsesPaiElements(jSubject) && (
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Elemen PAI</label>
          <select
            value={jElementPai === 'Umum' ? "Al-Qur'an dan Hadis" : jElementPai}
            onChange={(e) => setJElementPai(e.target.value as ElementPai)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            {PAI_ELEMENTS.map((el) => (
              <option key={el} value={el}>{el}</option>
            ))}
          </select>
        </div>
      )}
      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">
          Ringkasan Hadir
        </label>
        <input
          type="text"
          maxLength={120}
          value={jAttendanceSummary}
          onChange={(e) => setJAttendanceSummary(e.target.value)}
          placeholder="H: 30 · S: 1 · I: 0 · A: 0"
          className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
        />
      </div>
    </div>
  );
}
