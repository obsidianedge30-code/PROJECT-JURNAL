import type { Dispatch, SetStateAction } from 'react';
import type { ClassAnalyticsItem } from './analyticsTypes';
import type { ClassRoom, WorkspaceTab } from '../../types/pai';

interface ClassDetailPanelProps {
  activeClassId: string;
  activeSubject: string;
  classes: ClassRoom[];
  kktp: number;
  onNavigateTab: (tab: WorkspaceTab, classId?: string, subject?: string) => void;
  onSelectClass: (classId: string) => void;
  selectedClassData: ClassAnalyticsItem;
  setActiveClassId: Dispatch<SetStateAction<string>>;
}

import { ClassHistoryTable } from './ClassHistoryTable';
import { ClassPresenceCard } from './ClassPresenceCard';
import { ClassProgressCard } from './ClassProgressCard';
import { ClassScoreCard } from './ClassScoreCard';
import { ClassSelectorBar } from './ClassSelectorBar';

export function ClassDetailPanel({
  activeClassId,
  activeSubject,
  classes,
  kktp,
  onNavigateTab,
  onSelectClass,
  selectedClassData,
  setActiveClassId,
}: ClassDetailPanelProps) {
  return (
    <div className="space-y-6">
      <ClassSelectorBar
        activeClassId={activeClassId}
        activeSubject={activeSubject}
        classes={classes}
        onNavigateTab={onNavigateTab}
        onSelectClass={onSelectClass}
        setActiveClassId={setActiveClassId}
      />

      {/* Rincian Status Kelas Terpilih */}
      <div className="grid lg:grid-cols-3 gap-6">
        <ClassProgressCard
          selectedClassData={selectedClassData}
        />

        <ClassPresenceCard
          selectedClassData={selectedClassData}
        />

        <ClassScoreCard
          kktp={kktp}
          selectedClassData={selectedClassData}
        />
      </div>

      <ClassHistoryTable
        activeSubject={activeSubject}
        selectedClassData={selectedClassData}
      />
    </div>
  );
}
