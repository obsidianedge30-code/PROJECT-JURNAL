import type { Dispatch, SetStateAction } from 'react';
import type { ClassAnalyticsItem, ClassGapStatus, CrossClassAbsenceRow } from './analyticsTypes';
import type { ClassRoom, WorkspaceTab } from '../../types/pai';

interface AllClassesPanelProps {
  absenceClassFilter: string;
  absenceFilter: 'pantauan' | 'alpa' | 'izin_sakit' | 'semua_absen';
  absenceSearch: string;
  activeSubject: string;
  classAnalyticsList: ClassAnalyticsItem[];
  classGapStatusMap: Map<string, ClassGapStatus>;
  classes: ClassRoom[];
  crossClassAbsenceRows: CrossClassAbsenceRow[];
  filteredAbsenceRows: CrossClassAbsenceRow[];
  handleExportAbsenceCsv: () => void;
  loadingData: boolean;
  onNavigateTab: (tab: WorkspaceTab, classId?: string, subject?: string) => void;
  onSelectClass: (classId: string) => void;
  setAbsenceClassFilter: Dispatch<SetStateAction<string>>;
  setAbsenceFilter: Dispatch<SetStateAction<'pantauan' | 'alpa' | 'izin_sakit' | 'semua_absen'>>;
  setAbsenceSearch: Dispatch<SetStateAction<string>>;
  setActiveClassId: Dispatch<SetStateAction<string>>;
  setViewScope: Dispatch<SetStateAction<'semua' | 'perkelas'>>;
}

import { AbsenceWatchPanel } from './AbsenceWatchPanel';
import { AllClassesTable } from './AllClassesTable';

export function AllClassesPanel({
  absenceClassFilter,
  absenceFilter,
  absenceSearch,
  activeSubject,
  classAnalyticsList,
  classGapStatusMap,
  classes,
  crossClassAbsenceRows,
  filteredAbsenceRows,
  handleExportAbsenceCsv,
  loadingData,
  onNavigateTab,
  onSelectClass,
  setAbsenceClassFilter,
  setAbsenceFilter,
  setAbsenceSearch,
  setActiveClassId,
  setViewScope,
}: AllClassesPanelProps) {
  return (
    <div className="space-y-6">
      <AllClassesTable
        activeSubject={activeSubject}
        classAnalyticsList={classAnalyticsList}
        classGapStatusMap={classGapStatusMap}
        setActiveClassId={setActiveClassId}
        setViewScope={setViewScope}
      />

      <AbsenceWatchPanel
        absenceClassFilter={absenceClassFilter}
        absenceFilter={absenceFilter}
        absenceSearch={absenceSearch}
        activeSubject={activeSubject}
        classes={classes}
        crossClassAbsenceRows={crossClassAbsenceRows}
        filteredAbsenceRows={filteredAbsenceRows}
        handleExportAbsenceCsv={handleExportAbsenceCsv}
        loadingData={loadingData}
        onNavigateTab={onNavigateTab}
        onSelectClass={onSelectClass}
        setAbsenceClassFilter={setAbsenceClassFilter}
        setAbsenceFilter={setAbsenceFilter}
        setAbsenceSearch={setAbsenceSearch}
      />
    </div>
  );
}
