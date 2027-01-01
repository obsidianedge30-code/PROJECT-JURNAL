import type { Dispatch, SetStateAction } from 'react';
import { getSubjectTheme } from '../../lib/subjectTheme';

interface SubjectSwitcherProps {
  activeSubject: string;
  onSelectSubject: (subject: string) => void;
  setSavedNotice: Dispatch<SetStateAction<string | null>>;
  subjects: string[];
}

export function SubjectSwitcher({
  activeSubject,
  onSelectSubject,
  setSavedNotice,
  subjects,
}: SubjectSwitcherProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {subjects.map((subj) => {
        const theme = getSubjectTheme(subj, subjects);
        const active = subj === activeSubject;
        return (
          <button
            key={subj}
            type="button"
            onClick={() => {
              onSelectSubject(subj);
              setSavedNotice(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap ${
              active ? theme.activeSegment : theme.inactiveSegment
            }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-xs shrink-0 ${active ? 'bg-white' : theme.swatchBg}`}
              aria-hidden="true"
            />
            <span>{subj}</span>
          </button>
        );
      })}
    </div>
  );
}
