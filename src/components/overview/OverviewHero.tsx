import { BarChart3, Database, Settings } from 'lucide-react';
import { getSubjectTheme } from '../../lib/subjectTheme';
import type { ClassRoom, TeacherProfile, WorkspaceTab } from '../../types/pai';

interface OverviewHeroProps {
  classes: ClassRoom[];
  feedback: string | null;
  handleSeedSample: () => void;
  onNavigate: (tab: WorkspaceTab, classId?: string, subject?: string) => void;
  openProfileEditor: () => void;
  profile: TeacherProfile | null;
  seeding: boolean;
  subjects: string[];
  userDisplayName: string;
}

export function OverviewHero({
  classes,
  feedback,
  handleSeedSample,
  onNavigate,
  openProfileEditor,
  profile,
  seeding,
  subjects,
  userDisplayName,
}: OverviewHeroProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>{profile?.schoolName || 'Sekolah Menengah Pertama'}</span>
            <span aria-hidden="true">·</span>
            <span>Tahun Ajaran {profile?.academicYear || '2026/2027'}</span>
            <span aria-hidden="true">·</span>
            <span>Semester {profile?.semester || 'Ganjil'}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">KKTP {profile?.kktp ?? 75}</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight text-balance">
            Assalamu&apos;alaikum, {profile?.name || userDisplayName || 'Bapak/Ibu Guru'}
          </h2>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold">
            <span className="text-slate-500 font-medium">Mapel Diampu:</span>
            {subjects.map((subj, idx) => {
              const theme = getSubjectTheme(subj, subjects);
              return (
                <span
                  key={subj}
                  className={`inline-flex items-center gap-1.5 ${theme.subTextAccent}`}
                >
                  <span
                    className={`w-2 h-2 rounded-xs shrink-0 ${theme.swatchBg}`}
                    aria-hidden="true"
                  />
                  <span>{subj}</span>
                  {idx < subjects.length - 1 && (
                    <span className="text-slate-300 ml-1" aria-hidden="true">
                      ·
                    </span>
                  )}
                </span>
              );
            })}
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Ikuti urutan 5 langkah di bawah ini untuk mengelola jadwal, absensi, nilai, dan jurnal mengajar untuk mata pelajaran {subjects.join(' & ')}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('analisis')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-emerald-800 bg-emerald-100/80 hover:bg-emerald-200/80 border border-emerald-300 rounded-lg transition-colors whitespace-nowrap shadow-2xs"
          >
            <BarChart3 className="w-4 h-4 text-emerald-700" />
            <span>Analisis &amp; Rangkuman</span>
          </button>
          <button
            type="button"
            onClick={openProfileEditor}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Settings className="w-4 h-4" />
            <span>Pengaturan Profil</span>
          </button>
          {classes.length === 0 && (
            <button
              type="button"
              onClick={handleSeedSample}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              <Database className="w-4 h-4" />
              <span>{seeding ? 'Memuat Contoh...' : 'Muat Contoh Data Awal'}</span>
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div className="mt-5 p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-800">
          {feedback}
        </div>
      )}
    </div>
  );
}
