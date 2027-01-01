import { lazy, Suspense } from 'react';
import { OverviewGuideView } from '../OverviewGuideView';
import { ClassesStudentsView } from '../ClassesStudentsView';
import { ScheduleView } from '../ScheduleView';
import { GradebookView } from '../GradebookView';
import type { useWorkspaceData } from './useWorkspaceData';
import type { useWorkspaceNavigation } from './useWorkspaceNavigation';

// Heavy views are lazy-loaded to keep the initial bundle small; each
// becomes its own chunk fetched only when its tab is opened.
const ClassAnalyticsView = lazy(() =>
  import('../ClassAnalyticsView').then((m) => ({ default: m.ClassAnalyticsView })),
);
const AttendanceJournalView = lazy(() =>
  import('../AttendanceJournalView').then((m) => ({ default: m.AttendanceJournalView })),
);
const ExamGraderView = lazy(() =>
  import('../ExamGraderView').then((m) => ({ default: m.ExamGraderView })),
);
const CurriculumBankView = lazy(() =>
  import('../CurriculumBankView').then((m) => ({ default: m.CurriculumBankView })),
);
const TextbookLibraryView = lazy(() =>
  import('../TextbookLibraryView').then((m) => ({ default: m.TextbookLibraryView })),
);
const ModulAjarView = lazy(() =>
  import('../ModulAjarView').then((m) => ({ default: m.ModulAjarView })),
);
const LkpdView = lazy(() =>
  import('../LkpdView').then((m) => ({ default: m.LkpdView })),
);
const KaldikView = lazy(() =>
  import('../KaldikView').then((m) => ({ default: m.KaldikView })),
);


interface AppTabContentProps {
  data: ReturnType<typeof useWorkspaceData>;
  nav: ReturnType<typeof useWorkspaceNavigation>;
  teacherSubjects: string[];
}

export function AppTabContent({ data, nav, teacherSubjects }: AppTabContentProps) {
  const {
    assessments,
    classes,
    curriculumItems,
    examAnswerKeys,
    examGradings,
    journals,
    kaldikEvents,
    lkpds,
    modulAjars,
    profile,
    refreshWorkspace,
    schedules,
    selectedClassId,
    selectedSubject,
    sessions,
    setSelectedClassId,
    setSelectedSubject,
    students,
    textbooks,
    user,
  } = data;
  const {
    activeTab,
    handleNavigate,
    handleOpenLkpdTarget,
    handleOpenModulTarget,
    handleUseCurriculumInJournal,
    lkpdNavTarget,
    setLkpdNavTarget,
    modulNavTarget,
    setModulNavTarget,
    presetCurriculumItem,
    setPresetCurriculumItem,
    unifiedSubView,
  } = nav;

  if (!user) return null;

  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      }
    >
      {activeTab === 'beranda' && (
        <OverviewGuideView
          uid={user.uid}
          userDisplayName={user.displayName || ''}
          profile={profile}
          subjects={teacherSubjects}
          classes={classes}
          students={students}
          schedules={schedules}
          sessions={sessions}
          assessments={assessments}
          journals={journals}
          onNavigate={handleNavigate}
          onRefreshAll={refreshWorkspace}
        />
      )}

      {activeTab === 'analisis' && (
        <ClassAnalyticsView
          uid={user.uid}
          profile={profile}
          subjects={teacherSubjects}
          classes={classes}
          students={students}
          sessions={sessions}
          assessments={assessments}
          journals={journals}
          curriculumItems={curriculumItems}
          selectedSubject={selectedSubject}
          selectedClassId={selectedClassId}
          onSelectSubject={setSelectedSubject}
          onSelectClass={setSelectedClassId}
          onNavigateTab={handleNavigate}
        />
      )}

      {activeTab === 'kelas' && (
        <ClassesStudentsView
          uid={user.uid}
          profile={profile}
          classes={classes}
          students={students}
          selectedClassId={selectedClassId}
          onSelectClass={setSelectedClassId}
          onRefreshAll={refreshWorkspace}
        />
      )}

      {activeTab === 'jadwal' && (
        <ScheduleView
          uid={user.uid}
          subjects={teacherSubjects}
          classes={classes}
          schedules={schedules}
          onRefreshAll={refreshWorkspace}
          onNavigateWithClass={handleNavigate}
        />
      )}

      {(activeTab === 'jurnal' || activeTab === 'absensi') && (
        <AttendanceJournalView
          uid={user.uid}
          subjects={teacherSubjects}
          classes={classes}
          students={students}
          sessions={sessions}
          journals={journals}
          curriculumItems={curriculumItems}
          textbooks={textbooks}
          selectedClassId={selectedClassId}
          selectedSubject={selectedSubject}
          initialSubView={unifiedSubView}
          presetCurriculumItem={presetCurriculumItem}
          onClearPreset={() => setPresetCurriculumItem(null)}
          onSelectClass={setSelectedClassId}
          onSelectSubject={setSelectedSubject}
          onRefreshAll={refreshWorkspace}
        />
      )}

      {activeTab === 'nilai' && (
        <GradebookView
          uid={user.uid}
          profile={profile}
          subjects={teacherSubjects}
          classes={classes}
          students={students}
          assessments={assessments}
          selectedClassId={selectedClassId}
          selectedSubject={selectedSubject}
          onSelectClass={setSelectedClassId}
          onSelectSubject={setSelectedSubject}
          onRefreshAll={refreshWorkspace}
        />
      )}

      {activeTab === 'ulangan' && (
        <ExamGraderView
          uid={user.uid}
          profile={profile}
          subjects={teacherSubjects}
          classes={classes}
          students={students}
          assessments={assessments}
          examGradings={examGradings}
          examAnswerKeys={examAnswerKeys}
          selectedClassId={selectedClassId}
          selectedSubject={selectedSubject}
          onSelectClass={setSelectedClassId}
          onSelectSubject={setSelectedSubject}
          onRefreshAll={refreshWorkspace}
          onNavigateToGradebook={(cid: string | undefined, subj: string | undefined) => handleNavigate('nilai', cid, subj)}
        />
      )}

      {activeTab === 'materi' && (
        <CurriculumBankView
          uid={user.uid}
          profile={profile}
          subjects={teacherSubjects}
          curriculumItems={curriculumItems}
          lkpds={lkpds}
          onRefreshAll={refreshWorkspace}
          onUseInJournal={handleUseCurriculumInJournal}
          onOpenLkpd={handleOpenLkpdTarget}
        />
      )}

      {activeTab === 'buku' && (
        <TextbookLibraryView
          uid={user.uid}
          profile={profile}
          subjects={teacherSubjects}
          textbooks={textbooks}
          curriculumItems={curriculumItems}
          lkpds={lkpds}
          modulAjars={modulAjars}
          onRefreshAll={refreshWorkspace}
          onNavigateToMateri={() => handleNavigate('materi')}
          onNavigateToLkpd={handleOpenLkpdTarget}
          onNavigateToModul={handleOpenModulTarget}
          onUseInJournal={handleUseCurriculumInJournal}
        />
      )}

      {activeTab === 'modul' && (
        <ModulAjarView
          uid={user.uid}
          profile={profile}
          subjects={teacherSubjects}
          modulAjars={modulAjars}
          curriculumItems={curriculumItems}
          textbooks={textbooks}
          initialSelectedModulId={modulNavTarget.modulId}
          initialFilterBookId={modulNavTarget.bookId}
          onClearExternalFilter={() => setModulNavTarget({})}
          onRefreshAll={refreshWorkspace}
          onNavigateToBooks={() => handleNavigate('buku')}
        />
      )}

      {activeTab === 'lkpd' && (
        <LkpdView
          uid={user.uid}
          profile={profile}
          subjects={teacherSubjects}
          lkpds={lkpds}
          curriculumItems={curriculumItems}
          textbooks={textbooks}
          initialSelectedLkpdId={lkpdNavTarget.lkpdId}
          initialFilterBookId={lkpdNavTarget.bookId}
          onClearExternalFilter={() => setLkpdNavTarget({})}
          onRefreshAll={refreshWorkspace}
          onNavigateToBooks={() => handleNavigate('buku')}
        />
      )}

      {activeTab === 'kaldik' && (
        <KaldikView
          uid={user.uid}
          profile={profile}
          kaldikEvents={kaldikEvents}
          onRefreshAll={refreshWorkspace}
        />
      )}
    </Suspense>
  );
}
