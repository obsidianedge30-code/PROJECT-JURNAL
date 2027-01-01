import { lazy, Suspense } from 'react';
import { LoginView } from './components/LoginView';
import { AppSidebar, NAV_ITEMS } from './components/app-shell/AppSidebar';
import { AppTopBar } from './components/app-shell/AppTopBar';
import { useWorkspaceData } from './components/app-shell/useWorkspaceData';
import { useWorkspaceNavigation } from './components/app-shell/useWorkspaceNavigation';
import { OverviewGuideView } from './components/OverviewGuideView';
import { ClassesStudentsView } from './components/ClassesStudentsView';
import { ScheduleView } from './components/ScheduleView';
import { GradebookView } from './components/GradebookView';

// Heavy views are lazy-loaded to keep the initial bundle small; each
// becomes its own chunk fetched only when its tab is opened.
const ClassAnalyticsView = lazy(() =>
  import('./components/ClassAnalyticsView').then((m) => ({ default: m.ClassAnalyticsView })),
);
const AttendanceJournalView = lazy(() =>
  import('./components/AttendanceJournalView').then((m) => ({ default: m.AttendanceJournalView })),
);
const ExamGraderView = lazy(() =>
  import('./components/ExamGraderView').then((m) => ({ default: m.ExamGraderView })),
);
const CurriculumBankView = lazy(() =>
  import('./components/CurriculumBankView').then((m) => ({ default: m.CurriculumBankView })),
);
const TextbookLibraryView = lazy(() =>
  import('./components/TextbookLibraryView').then((m) => ({ default: m.TextbookLibraryView })),
);
const ModulAjarView = lazy(() =>
  import('./components/ModulAjarView').then((m) => ({ default: m.ModulAjarView })),
);
const LkpdView = lazy(() =>
  import('./components/LkpdView').then((m) => ({ default: m.LkpdView })),
);
const KaldikView = lazy(() =>
  import('./components/KaldikView').then((m) => ({ default: m.KaldikView })),
);
import { DEFAULT_SUBJECTS } from './types/pai';


export default function App() {
  const {
    assessments,
    authReady,
    classes,
    curriculumItems,
    examAnswerKeys,
    examGradings,
    handleSignOut,
    journals,
    kaldikEvents,
    lkpds,
    loadingData,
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
  } = useWorkspaceData();

  const {
    activeTab,
    handleNavigate,
    handleOpenLkpdTarget,
    handleOpenModulTarget,
    handleUseCurriculumInJournal,
    lkpdNavTarget,
    setLkpdNavTarget,
    mobileMenuOpen,
    modulNavTarget,
    setModulNavTarget,
    presetCurriculumItem,
    setMobileMenuOpen,
    setPresetCurriculumItem,
    unifiedSubView,
  } = useWorkspaceNavigation({
    classes,
    selectedClassId,
    setSelectedClassId,
    setSelectedSubject,
  });








  const teacherSubjects =
    profile?.subjects && profile.subjects.length > 0 ? profile.subjects : DEFAULT_SUBJECTS;



  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-sm text-slate-500">Memuat ruang kerja...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden no-print"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <AppSidebar
        activeTab={activeTab}
        handleNavigate={handleNavigate}
        handleSignOut={handleSignOut}
        mobileMenuOpen={mobileMenuOpen}
        profile={profile}
        setMobileMenuOpen={setMobileMenuOpen}
        user={user}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <AppTopBar
          activeNavLabel={activeNav.label}
          activeTab={activeTab}
          handleNavigate={handleNavigate}
          setMobileMenuOpen={setMobileMenuOpen}
        />

        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {loadingData && classes.length === 0 && !profile ? (
            <div className="space-y-4">
              <div className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
              <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
            </div>
          ) : (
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
          )}
        </main>
      </div>
    </div>
  );
}
