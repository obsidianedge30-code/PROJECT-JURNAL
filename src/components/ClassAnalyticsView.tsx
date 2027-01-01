import { AllClassesPanel } from './class-analytics/AllClassesPanel';
import { AnalyticsHeader } from './class-analytics/AnalyticsHeader';
import { ClassDetailPanel } from './class-analytics/ClassDetailPanel';
import { GapAlertsPanel } from './class-analytics/GapAlertsPanel';
import { MetricCards } from './class-analytics/MetricCards';
import { SubjectFilterBar } from './class-analytics/SubjectFilterBar';
import { useClassAnalyticsData } from './class-analytics/useClassAnalyticsData';
import { useAbsenceAnalytics } from './class-analytics/useAbsenceAnalytics';
import { useClassGapAnalysis } from './class-analytics/useClassGapAnalysis';
import { type Assessment, type AttendanceSession, type ClassRoom, type CurriculumItem, type Student, type TeacherProfile, type TeachingJournal, type WorkspaceTab } from '../types/pai';

interface ClassAnalyticsViewProps {
  uid: string;
  profile: TeacherProfile | null;
  subjects: string[];
  classes: ClassRoom[];
  students: Student[];
  sessions: AttendanceSession[];
  assessments: Assessment[];
  journals: TeachingJournal[];
  curriculumItems: CurriculumItem[];
  selectedSubject: string;
  selectedClassId: string;
  onSelectSubject: (subject: string) => void;
  onSelectClass: (classId: string) => void;
  onNavigateTab: (tab: WorkspaceTab, classId?: string, subject?: string) => void;
}

export function ClassAnalyticsView({
  uid,
  profile,
  subjects,
  classes,
  students,
  sessions,
  assessments,
  journals,
  selectedSubject,
  selectedClassId,
  onSelectSubject,
  onSelectClass,
  onNavigateTab,
}: ClassAnalyticsViewProps) {
  const activeSubject = subjects.includes(selectedSubject) ? selectedSubject : subjects[0];
  const kktp = profile?.kktp ?? 75;

  const analyticsData = useClassAnalyticsData({
    activeSubject,
    assessments,
    classes,
    journals,
    kktp,
    selectedClassId,
    sessions,
    students,
    subjects,
    uid,
  });

  const {
    absenceClassFilter,
    absenceFilter,
    absenceSearch,
    activeClassId,
    classAnalyticsList,
    classGapStatusMap,
    crossClassAbsenceRows,
    filteredAbsenceRows,
    globalMetrics,
    handleExportAbsenceCsv,
    handleExportCsv,
    loadingData,
    parallelGaps,
    selectedClassData,
    setAbsenceClassFilter,
    setAbsenceFilter,
    setAbsenceSearch,
    setActiveClassId,
    setViewScope,
    viewScope,
} = {
    ...analyticsData,
    ...useAbsenceAnalytics({ activeSubject, classAnalyticsList: analyticsData.classAnalyticsList }),
    ...useClassGapAnalysis({ activeClassId: analyticsData.activeClassId, activeSubject, classAnalyticsList: analyticsData.classAnalyticsList, classes, students }),
  };


  return (
    <div className="space-y-6">
      {/* Header & Mode Switcher */}
      <AnalyticsHeader
        handleExportCsv={handleExportCsv}
        setViewScope={setViewScope}
        viewScope={viewScope}
      />

      {/* Subject Filter Buttons with Contrast Theme */}
      <SubjectFilterBar
        activeSubject={activeSubject}
        onSelectSubject={onSelectSubject}
        subjects={subjects}
      />

      {/* 4 Quick Key Metric Cards */}
      <MetricCards
        globalMetrics={globalMetrics}
        kktp={kktp}
        parallelGaps={parallelGaps}
      />

      {/* PANEL PERINGATAN KESENJANGAN MATERI (GAP ALERTS) */}
      <GapAlertsPanel
        activeSubject={activeSubject}
        onNavigateTab={onNavigateTab}
        onSelectClass={onSelectClass}
        parallelGaps={parallelGaps}
      />

      {/* MODE 1: SEMUA KELAS (KOMPARASI TABEL SISTEMATIS) */}
      {viewScope === 'semua' && (
        <AllClassesPanel
          absenceClassFilter={absenceClassFilter}
          absenceFilter={absenceFilter}
          absenceSearch={absenceSearch}
          activeSubject={activeSubject}
          classAnalyticsList={classAnalyticsList}
          classGapStatusMap={classGapStatusMap}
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
          setActiveClassId={setActiveClassId}
          setViewScope={setViewScope}
        />
      )}

      {/* MODE 2: DETAIL PER KELAS */}
      {viewScope === 'perkelas' && selectedClassData && (
        <ClassDetailPanel
          activeClassId={activeClassId}
          activeSubject={activeSubject}
          classes={classes}
          kktp={kktp}
          onNavigateTab={onNavigateTab}
          onSelectClass={onSelectClass}
          selectedClassData={selectedClassData}
          setActiveClassId={setActiveClassId}
        />
      )}
    </div>
  );
}
