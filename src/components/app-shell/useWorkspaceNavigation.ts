import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { ClassRoom, CurriculumItem, WorkspaceTab } from '../../types/pai';

interface UseWorkspaceNavigationParams {
  classes: ClassRoom[];
  selectedClassId: string;
  setSelectedClassId: Dispatch<SetStateAction<string>>;
  setSelectedSubject: Dispatch<SetStateAction<string>>;
}

export function useWorkspaceNavigation({
  classes,
  selectedClassId,
  setSelectedClassId,
  setSelectedSubject,
}: UseWorkspaceNavigationParams) {

const [activeTab, setActiveTab] = useState<WorkspaceTab>('beranda');
const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

const [lkpdNavTarget, setLkpdNavTarget] = useState<{ lkpdId?: string; bookId?: string }>({});
const [modulNavTarget, setModulNavTarget] = useState<{ modulId?: string; bookId?: string }>({});
const [unifiedSubView, setUnifiedSubView] = useState<'catat' | 'riwayat' | 'rekap'>('catat');
const [presetCurriculumItem, setPresetCurriculumItem] = useState<CurriculumItem | null>(null);

const handleNavigate = (tab: WorkspaceTab, classId?: string, subject?: string) => {
  if (classId) {
    setSelectedClassId(classId);
  }
  if (subject) {
    setSelectedSubject(subject);
  }
  const normalizedTab: WorkspaceTab = tab === 'absensi' ? 'jurnal' : tab;
  if (tab === 'absensi' || tab === 'jurnal') {
    setUnifiedSubView('catat');
  }
  setActiveTab(normalizedTab);
  setMobileMenuOpen(false);
};

const handleUseCurriculumInJournal = (item: CurriculumItem) => {
  const matchedClass =
    classes.find((c) => c.gradeLevel === item.gradeLevel) ||
    classes.find((c) => c.id === selectedClassId) ||
    classes[0];
  if (matchedClass) setSelectedClassId(matchedClass.id);
  if (item.subject) setSelectedSubject(item.subject);
  setPresetCurriculumItem(item);
  setUnifiedSubView('catat');
  setActiveTab('jurnal');
  setMobileMenuOpen(false);
};

const handleOpenLkpdTarget = (options?: { bookId?: string; lkpdId?: string }) => {
  setLkpdNavTarget(options || {});
  setActiveTab('lkpd');
  setMobileMenuOpen(false);
};

const handleOpenModulTarget = (options?: { bookId?: string; modulId?: string }) => {
  setModulNavTarget(options || {});
  setActiveTab('modul');
  setMobileMenuOpen(false);
};

return {
  activeTab,
  mobileMenuOpen,
  setMobileMenuOpen,
  lkpdNavTarget,
  setLkpdNavTarget,
  modulNavTarget,
  setModulNavTarget,
  unifiedSubView,
  setUnifiedSubView,
  presetCurriculumItem,
  setPresetCurriculumItem,
  handleNavigate,
  handleUseCurriculumInJournal,
  handleOpenLkpdTarget,
  handleOpenModulTarget,
};
}
