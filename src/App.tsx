import { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { AppShell } from './components/AppShell.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { DEMO_COURSES } from './data/demoCatalog.ts';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { CoursesPage } from './pages/CoursesPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { LearningWorkspacePage } from './pages/LearningWorkspacePage.tsx';
import { LifeMapPage } from './pages/LifeMapPage.tsx';
import { OnboardingPage } from './pages/OnboardingPage.tsx';
import { OpportunitiesPage } from './pages/OpportunitiesPage.tsx';
import { OrganizationDetailsPage } from './pages/OrganizationDetailsPage.tsx';
import { OrganizationsPage } from './pages/OrganizationsPage.tsx';
import { OrgPortalPage } from './pages/OrgPortalPage.tsx';
import { ProfileAnalysisPage } from './pages/ProfileAnalysisPage.tsx';
import { ProgressTrackingPage } from './pages/ProgressTrackingPage.tsx';
import { RoadmapDetailsPage } from './pages/RoadmapDetailsPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { StudentProfilePage } from './pages/StudentProfilePage.tsx';
import type { Course, Organization, PageRoute } from './types/index.ts';

function ScaleMapRouter() {
  const { firebaseUser, authReady, userAccount } = useAuth();
  const [route, setRoute] = useState<PageRoute>('landing');
  const [selectedOrg, setSelectedOrg] = useState<Organization | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(DEMO_COURSES[0]);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const navigate = (next: PageRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const renderPageContent = () => {
    if (!authReady) {
      return (
        <div className="min-h-screen bg-[#060A16] flex items-center justify-center text-sm text-slate-400">
          Initializing SCALE MAP workspace...
        </div>
      );
    }

    if (route === 'landing') {
      return <LandingPage onNavigate={navigate} isAuthenticated={Boolean(firebaseUser)} />;
    }

    if (route === 'auth' || !firebaseUser) {
      return <AuthPage onNavigate={navigate} />;
    }

    const activeRoute: PageRoute = route;

    return (
      <div className={userAccount?.preferredTheme === 'midnight' ? 'bg-[#040711]' : ''}>
        <AppShell currentRoute={activeRoute} onNavigate={navigate}>
          {activeRoute === 'dashboard' && <DashboardPage onNavigate={navigate} />}
          {activeRoute === 'onboarding' && <OnboardingPage onNavigate={navigate} />}
          {activeRoute === 'analysis' && <ProfileAnalysisPage onNavigate={navigate} />}
          {activeRoute === 'life-map' && <LifeMapPage onNavigate={navigate} />}
          {activeRoute === 'roadmap-details' && <RoadmapDetailsPage onNavigate={navigate} />}
          {activeRoute === 'organizations' && (
            <OrganizationsPage
              onNavigate={navigate}
              onSelectOrganization={(org) => setSelectedOrg(org)}
            />
          )}
          {activeRoute === 'organization-details' && (
            <OrganizationDetailsPage organization={selectedOrg} onNavigate={navigate} />
          )}
          {activeRoute === 'org-portal' && <OrgPortalPage />}
          {activeRoute === 'courses' && (
            <CoursesPage
              onNavigate={navigate}
              onOpenCourse={(course) => setSelectedCourse(course)}
            />
          )}
          {activeRoute === 'learning-workspace' && (
            <LearningWorkspacePage
              selectedCourse={selectedCourse}
              onSelectCourse={(course) => setSelectedCourse(course)}
              onNavigate={navigate}
            />
          )}
          {activeRoute === 'opportunities' && <OpportunitiesPage onNavigate={navigate} />}
          {activeRoute === 'progress' && <ProgressTrackingPage onNavigate={navigate} />}
          {activeRoute === 'profile' && <StudentProfilePage onNavigate={navigate} />}
          {activeRoute === 'settings' && <SettingsPage />}
          {activeRoute === 'admin' && <AdminDashboardPage />}
        </AppShell>
      </div>
    );
  };

  return (
    <>
      {mapsQuotaExceeded && (
        <div className="sticky top-0 z-50 bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
            <span>
              Google Maps demo key quota or authorization limit reached. Map views and Places
              discovery may be temporarily unavailable until quota resets or a billed Google Maps
              API key is configured in environment secrets.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMapsQuotaExceeded(false)}
            className="p-1 text-amber-800 hover:text-amber-950"
            aria-label="Dismiss Google Maps notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {renderPageContent()}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ScaleMapRouter />
      </AuthProvider>
    </ErrorBoundary>
  );
}
