import type { Dispatch, SetStateAction } from 'react';
import { getSubjectTheme } from '../../lib/subjectTheme';

interface ScheduleSubjectFilterProps {
  filterSubject: string;
  setFilterSubject: Dispatch<SetStateAction<string>>;
  subjects: string[];
}

export function ScheduleSubjectFilter({
  filterSubject,
  setFilterSubject,
  subjects,
}: ScheduleSubjectFilterProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => setFilterSubject('all')}
        className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
          filterSubject === 'all'
            ? 'bg-slate-900 text-white border-slate-900'
            : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
        }`}
      >
        Semua Mapel
      </button>
      {subjects.map((subj) => {
        const theme = getSubjectTheme(subj, subjects);
        const active = filterSubject === subj;
        return (
          <button
            key={subj}
            type="button"
            onClick={() => setFilterSubject(subj)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
              active ? theme.activeSegment : theme.inactiveSegment
            }`}
          >
            <span
              className={`w-2 h-2 rounded-xs shrink-0 ${active ? 'bg-white' : theme.swatchBg}`}
              aria-hidden="true"
            />
            <span>{subj}</span>
          </button>
        );
      })}
    </div>
  );
}
