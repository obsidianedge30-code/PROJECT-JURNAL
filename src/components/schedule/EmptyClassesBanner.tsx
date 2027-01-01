import type { WorkspaceTab } from '../../types/pai';

interface EmptyClassesBannerProps {
  onNavigateWithClass: (tab: WorkspaceTab, classId: string, subject?: string) => void;
}

export function EmptyClassesBanner({
  onNavigateWithClass,
}: EmptyClassesBannerProps) {
  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <p className="text-sm text-amber-900">
        Sebelum membuat jadwal mengajar, daftarkan minimal satu kelas terlebih dahulu di menu Kelas &amp; Siswa.
      </p>
      <button
        type="button"
        onClick={() => onNavigateWithClass('kelas', '')}
        className="px-4 py-2 text-xs font-medium text-white bg-amber-700 hover:bg-amber-800 rounded-lg whitespace-nowrap shrink-0"
      >
        Ke Menu Kelas &amp; Siswa
      </button>
    </div>
  );
}
