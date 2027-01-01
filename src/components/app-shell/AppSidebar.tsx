import type { Dispatch, SetStateAction } from 'react';
import type { User } from 'firebase/auth';
import {
  BarChart3,
  BookMarked,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  ClipboardList,
  Compass,
  FileCheck2,
  GraduationCap,
  Layers,
  Library,
  LogOut,
  Users,
  X,
} from 'lucide-react';
import type { TeacherProfile, WorkspaceTab } from '../../types/pai';

export interface NavItem {
  id: WorkspaceTab;
  label: string;
  icon: typeof Compass;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'beranda', label: 'Panduan & Beranda', icon: Compass },
  { id: 'analisis', label: 'Analisis & Rangkuman', icon: BarChart3 },
  { id: 'kelas', label: 'Kelas & Siswa', icon: Users },
  { id: 'jadwal', label: 'Jadwal Mengajar', icon: CalendarDays },
  { id: 'jurnal', label: 'Absensi & Jurnal', icon: ClipboardCheck },
  { id: 'nilai', label: 'Daftar Nilai', icon: GraduationCap },
  { id: 'ulangan', label: 'Periksa Ulangan', icon: FileCheck2 },
  { id: 'materi', label: 'Materi, KD & IPK', icon: BookMarked },
  { id: 'buku', label: 'Buku & Bahan Ajar', icon: Library },
  { id: 'modul', label: 'Modul Ajar', icon: Layers },
  { id: 'lkpd', label: 'LKPD Siswa', icon: ClipboardList },
  { id: 'kaldik', label: 'Kalender Pendidikan', icon: CalendarRange },
];

interface AppSidebarProps {
  activeTab: WorkspaceTab;
  handleNavigate: (tab: WorkspaceTab, classId?: string, subject?: string) => void;
  handleSignOut: () => Promise<void>;
  mobileMenuOpen: boolean;
  profile: TeacherProfile | null;
  setMobileMenuOpen: Dispatch<SetStateAction<boolean>>;
  user: User;
}

export function AppSidebar({
  activeTab,
  handleNavigate,
  handleSignOut,
  mobileMenuOpen,
  profile,
  setMobileMenuOpen,
  user,
}: AppSidebarProps) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 no-print ${
        mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div>
        <div className="h-16 px-6 border-b border-slate-200 flex items-center justify-between">
          <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Agenda Mengajar PAI
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Tutup menu"
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="p-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-700' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-200 space-y-3">
        <div className="px-2">
          <p className="text-xs font-semibold text-slate-900 truncate">
            {profile?.name || user.displayName || 'Guru PAI'}
          </p>
          <p className="text-xs text-slate-500 truncate mt-0.5">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Keluar Akun</span>
        </button>
      </div>
    </aside>
  );
}
