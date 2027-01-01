import { getSubjectTheme } from '../../lib/subjectTheme';

interface SubjectFilterBarProps {
  activeSubject: string;
  onSelectSubject: (subject: string) => void;
  subjects: string[];
}

export function SubjectFilterBar({
  activeSubject,
  onSelectSubject,
  subjects,
}: SubjectFilterBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {subjects.map((subj) => {
        const theme = getSubjectTheme(subj, subjects);
        const active = subj === activeSubject;
        return (
          <button
            key={subj}
            type="button"
            onClick={() => onSelectSubject(subj)}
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
