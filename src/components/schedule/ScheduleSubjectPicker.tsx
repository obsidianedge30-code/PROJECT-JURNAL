import type { Dispatch, SetStateAction } from 'react';
import { getSubjectTheme } from '../../lib/subjectTheme';

interface ScheduleSubjectPickerProps {
  setSubject: Dispatch<SetStateAction<string>>;
  subject: string;
  subjects: string[];
}

export function ScheduleSubjectPicker({
  setSubject,
  subject,
  subjects,
}: ScheduleSubjectPickerProps) {
  return (
  <div className="sm:col-span-2">
    <label className="block text-xs font-medium text-slate-700 mb-1.5">
      Mata Pelajaran *
    </label>
    {subjects.length <= 4 ? (
      <div className="flex flex-wrap gap-2">
        {subjects.map((subj) => {
          const theme = getSubjectTheme(subj, subjects);
          const selected = subject === subj;
          return (
            <button
              key={subj}
              type="button"
              onClick={() => setSubject(subj)}
              className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                selected ? theme.activeSegment : theme.inactiveSegment
              }`}
            >
              <span
                className={`w-2 h-2 rounded-xs shrink-0 ${selected ? 'bg-white' : theme.swatchBg}`}
                aria-hidden="true"
              />
              <span>{subj}</span>
            </button>
          );
        })}
      </div>
    ) : (
      <select
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
      >
        {subjects.map((subj) => (
          <option key={subj} value={subj}>
            {subj}
          </option>
        ))}
      </select>
    )}
  </div>
  );
}
