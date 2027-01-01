import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  BarChart3,
  BookMarked,
  BookOpen,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  ClipboardList,
  Compass,
  FileCheck2,
  FileText,
  GraduationCap,
  Layers,
  Library,
  LogOut,
  Menu,
  Users,
  X,
} from 'lucide-react';
import { auth } from './lib/firebase';
import {
  fetchAssessments,
  fetchAttendanceSessions,
  fetchClasses,
  fetchCurriculumItems,
  fetchExamAnswerKeys,
  fetchExamGradings,
  fetchJournals,
  fetchKaldikEvents,
  fetchLkpds,
  fetchModulAjars,
  fetchSchedules,
  fetchStudents,
  fetchTeacherProfile,
  fetchTextbooks,
} from './lib/firestoreService';
import { LoginView } from './components/LoginView';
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
import {
  DEFAULT_SUBJECTS,
  type Assessment,
  type AttendanceSession,
  type ClassRoom,
  type CurriculumItem,
  type ExamAnswerKey,
  type ExamGradingRecord,
  type KaldikEvent,
  type LkpdWorksheet,
  type ModulAjar,
  type Student,
  type TeacherProfile,
  type TeachingJournal,
  type TeachingSchedule,
  type Textbook,
  type WorkspaceTab,
} from './types/pai';

interface NavItem {
  id: WorkspaceTab;
  label: string;
  icon: typeof Compass;
}

const NAV_ITEMS: NavItem[] = [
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

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('beranda');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>(DEFAULT_SUBJECTS[0]);

  const [profile, setProfile] = useState<TeacherProfile | null>(null);
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [schedules, setSchedules] = useState<TeachingSchedule[]>([]);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [journals, setJournals] = useState<TeachingJournal[]>([]);
  const [curriculumItems, setCurriculumItems] = useState<CurriculumItem[]>([]);
  const [textbooks, setTextbooks] = useState<Textbook[]>([]);
  const [modulAjars, setModulAjars] = useState<ModulAjar[]>([]);
  const [lkpds, setLkpds] = useState<LkpdWorksheet[]>([]);
  const [kaldikEvents, setKaldikEvents] = useState<KaldikEvent[]>([]);
  const [examGradings, setExamGradings] = useState<ExamGradingRecord[]>([]);
  const [examAnswerKeys, setExamAnswerKeys] = useState<ExamAnswerKey[]>([]);

  const [lkpdNavTarget, setLkpdNavTarget] = useState<{ lkpdId?: string; bookId?: string }>({});
  const [modulNavTarget, setModulNavTarget] = useState<{ modulId?: string; bookId?: string }>({});
  const [unifiedSubView, setUnifiedSubView] = useState<'catat' | 'riwayat' | 'rekap'>('catat');
  const [presetCurriculumItem, setPresetCurriculumItem] = useState<CurriculumItem | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const refreshWorkspace = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    setLoadingData(true);
    try {
      const [
        profData,
        clsData,
        stuData,
        schData,
        sesData,
        assData,
        jrnData,
        kurData,
        bkData,
        modulData,
        lkpdData,
        kldData,
        examData,
        keyData,
      ] = await Promise.all([
        fetchTeacherProfile(uid),
        fetchClasses(uid),
        fetchStudents(uid),
        fetchSchedules(uid),
        fetchAttendanceSessions(uid),
        fetchAssessments(uid),
        fetchJournals(uid),
        fetchCurriculumItems(uid),
        fetchTextbooks(uid),
        fetchModulAjars(uid),
        fetchLkpds(uid),
        fetchKaldikEvents(uid),
        fetchExamGradings(uid),
        fetchExamAnswerKeys(uid),
      ]);

      setProfile(profData);
      setClasses(clsData);
      setStudents(stuData);
      setSchedules(schData);
      setSessions(sesData);
      setAssessments(assData);
      setJournals(jrnData);
      setCurriculumItems(kurData);
      setTextbooks(bkData);
      setModulAjars(modulData);
      setLkpds(lkpdData);
      setKaldikEvents(kldData);
      setExamGradings(examData);
      setExamAnswerKeys(keyData);

      const availableSubjects =
        profData?.subjects && profData.subjects.length > 0 ? profData.subjects : DEFAULT_SUBJECTS;
      setSelectedSubject((prev) =>
        prev && availableSubjects.includes(prev) ? prev : availableSubjects[0]
      );

      setSelectedClassId((prev) => {
        if (prev && clsData.some((c) => c.id === prev)) return prev;
        return clsData[0]?.id || '';
      });
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (authReady && user) {
      void refreshWorkspace();
    }
  }, [authReady, user?.uid, refreshWorkspace]);

  const teacherSubjects =
    profile?.subjects && profile.subjects.length > 0 ? profile.subjects : DEFAULT_SUBJECTS;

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

  const handleSignOut = async () => {
    await signOut(auth);
    setProfile(null);
    setClasses([]);
    setStudents([]);
    setSchedules([]);
    setSessions([]);
    setAssessments([]);
    setJournals([]);
    setCurriculumItems([]);
    setTextbooks([]);
    setModulAjars([]);
    setLkpds([]);
    setKaldikEvents([]);
    setExamGradings([]);
    setExamAnswerKeys([]);
  };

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

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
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
              <h1 className="font-semibold text-slate-900 truncate">{activeNav.label}</h1>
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
