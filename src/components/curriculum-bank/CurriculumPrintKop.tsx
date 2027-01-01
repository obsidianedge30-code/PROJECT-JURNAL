import type { TeacherProfile } from '../../types/pai';

interface CurriculumPrintKopProps {
  profile: TeacherProfile | null;
}

export function CurriculumPrintKop({
  profile,
}: CurriculumPrintKopProps) {
  return (
    <div className="hidden print:block border-b border-slate-300 pb-4 mb-4">
      <h1 className="text-lg font-bold text-slate-900">
        KUMPULAN MATERI, KOMPETENSI DASAR (KD), DAN INDIKATOR PENCAPAIAN KOMPETENSI (IPK)
      </h1>
      <p className="text-xs text-slate-600 mt-1">
        {profile?.schoolName || 'Sekolah Menengah Pertama'} · Tahun Ajaran {profile?.academicYear || '2026/2027'} · Guru: {profile?.name || 'Guru PAI'}
      </p>
    </div>
  );
}
