import { LoginView } from './components/LoginView';
import { AppSidebar, NAV_ITEMS } from './components/app-shell/AppSidebar';
import { AppTopBar } from './components/app-shell/AppTopBar';
import { AppTabContent } from './components/app-shell/AppTabContent';
import { useWorkspaceData } from './components/app-shell/useWorkspaceData';
import { useWorkspaceNavigation } from './components/app-shell/useWorkspaceNavigation';

import { DEFAULT_SUBJECTS } from './types/pai';


export default function App() {
  const data = useWorkspaceData();
const {
  authReady,
  classes,
  handleSignOut,
  loadingData,
  profile,
  selectedClassId,
  setSelectedClassId,
  setSelectedSubject,
  user,
} = data;

const nav = useWorkspaceNavigation({
    classes,
    selectedClassId,
    setSelectedClassId,
    setSelectedSubject,
});
const {
  activeTab,
  handleNavigate,
  mobileMenuOpen,
  setMobileMenuOpen,
} = nav;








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
            <AppTabContent
              data={data}
              nav={nav}
              teacherSubjects={teacherSubjects}
            />
          )}
        </main>
      </div>
    </div>
  );
}
