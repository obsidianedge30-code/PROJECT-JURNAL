import type { Dispatch, SetStateAction } from 'react';
import { BookOpen, Menu } from 'lucide-react';
import type { WorkspaceTab } from '../../types/pai';

interface AppTopBarProps {
  activeNavLabel: string;
  activeTab: WorkspaceTab;
  handleNavigate: (tab: WorkspaceTab, classId?: string, subject?: string) => void;
  setMobileMenuOpen: Dispatch<SetStateAction<boolean>>;
}

export function AppTopBar({
  activeNavLabel,
  activeTab,
  handleNavigate,
  setMobileMenuOpen,
}: AppTopBarProps) {
  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-8 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Buka menu navigasi"
          className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
            Agenda Mengajar SMP
          </span>
          <span className="text-slate-300 hidden sm:inline">/</span>
          <h1 className="font-semibold text-slate-900 truncate">{activeNavLabel}</h1>
        </div>
      </div>

      <button
        type="button"
        onClick={() => handleNavigate(activeTab === 'jurnal' ? 'modul' : 'jurnal')}
        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
      >
        <BookOpen className="w-3.5 h-3.5" />
        <span>{activeTab === 'jurnal' ? 'Buka Modul Ajar' : 'Absensi & Jurnal'}</span>
      </button>
    </header>
  );
}
