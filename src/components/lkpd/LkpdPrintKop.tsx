import type { SubjectTheme } from '../../lib/subjectTheme';
import { subjectUsesPaiElements } from '../../types/pai';
import type { LkpdWorksheet, TeacherProfile } from '../../types/pai';

interface LkpdPrintKopProps {
  activeLkpd: LkpdWorksheet;
  activeTheme: SubjectTheme;
  profile: TeacherProfile | null;
}

export function LkpdPrintKop({
  activeLkpd,
  activeTheme,
  profile,
}: LkpdPrintKopProps) {
  return (
    <header className={`border-b-2 pb-4 space-y-2 ${activeTheme.borderTint}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className={`inline-flex items-center gap-1.5 font-semibold ${activeTheme.subTextAccent}`}>
          <span
            className={`w-2.5 h-2.5 rounded-xs shrink-0 ${activeTheme.swatchBg}`}
            aria-hidden="true"
          />
          <span>{activeLkpd.subject}</span>
        </span>
        <span className="font-mono text-slate-600">
          {profile?.schoolName || 'Sekolah Menengah Pertama'} · T.A.{' '}
          {profile?.academicYear || '2026/2027'}
        </span>
      </div>

      <div>
        <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
          Lembar Kerja Peserta Didik (LKPD)
        </p>
        <h3 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
          {activeLkpd.lkpdTitle}
        </h3>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 pt-1">
        <span className="font-semibold text-slate-800">
          Kelas {activeLkpd.gradeLevel} · Semester {activeLkpd.semester}
        </span>
        {subjectUsesPaiElements(activeLkpd.subject) &&
          activeLkpd.elementPai !== 'Umum' && (
            <>
              <span>·</span>
              <span>Elemen: {activeLkpd.elementPai}</span>
            </>
          )}
        {activeLkpd.kdCode && (
          <>
            <span>·</span>
            <span className="font-mono font-semibold text-slate-800">
              {activeLkpd.kdCode}
            </span>
          </>
        )}
        {activeLkpd.pageRange && (
          <>
            <span>·</span>
            <span className="font-mono">{activeLkpd.pageRange}</span>
          </>
        )}
        <span>·</span>
        <span className="font-mono tabular-nums">
          Alokasi Waktu: {activeLkpd.estimatedMinutes} menit
        </span>
      </div>
    </header>
  );
}
