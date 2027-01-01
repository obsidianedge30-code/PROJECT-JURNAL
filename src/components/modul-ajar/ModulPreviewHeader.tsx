import type { SubjectTheme } from '../../lib/subjectTheme';
import type { ModulAjar, TeacherProfile } from '../../types/pai';

interface ModulPreviewHeaderProps {
  activeModul: ModulAjar;
  activeTheme: SubjectTheme;
  profile: TeacherProfile | null;
}

export function ModulPreviewHeader({
  activeModul,
  activeTheme,
  profile,
}: ModulPreviewHeaderProps) {
  return (
    <header className="text-center border-b-2 border-slate-900 pb-4 space-y-1">
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
        Perangkat Pembelajaran Kurikulum Merdeka
      </p>
      <h3 className="text-lg sm:text-xl font-bold text-slate-900">
        {activeModul.moduleTitle}
      </h3>
      <p className={`text-xs font-semibold ${activeTheme.subTextAccent}`}>
        {activeModul.subject} · {activeModul.phase} · Semester {activeModul.semester}
      </p>
      <p className="text-xs text-slate-500">
        {profile?.schoolName || 'SMP Negeri / Swasta'} · Tahun Ajaran{' '}
        {profile?.academicYear || '2026/2027'}
      </p>
    </header>
  );
}
