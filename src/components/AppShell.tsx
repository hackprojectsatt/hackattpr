import { useState, type ReactNode } from 'react';
import {
  BarChart3,
  BookOpen,
  Building2,
  Compass,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Menu,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import type { PageRoute } from '../types/index.ts';

interface AppShellProps {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  children: ReactNode;
}

interface NavItem {
  route: PageRoute;
  label: string;
  icon: typeof LayoutDashboard;
  group: 'core' | 'discover' | 'account';
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { route: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'core' },
  { route: 'life-map', label: 'My Life Map', icon: Compass, group: 'core' },
  { route: 'roadmap-details', label: 'Roadmap Details', icon: FileText, group: 'core' },
  { route: 'analysis', label: 'AI Profile Analysis', icon: Sparkles, group: 'core' },
  { route: 'progress', label: 'Progress Tracking', icon: BarChart3, group: 'core' },
  { route: 'organizations', label: 'Explore Organizations', icon: MapIcon, group: 'discover' },
  { route: 'courses', label: 'Course Discovery', icon: GraduationCap, group: 'discover' },
  { route: 'learning-workspace', label: 'Learning Workspace', icon: BookOpen, group: 'discover' },
  { route: 'opportunities', label: 'Opportunities', icon: Target, group: 'discover' },
  { route: 'org-portal', label: 'Organization Portal', icon: Building2, group: 'discover' },
  { route: 'onboarding', label: 'Student Onboarding', icon: User, group: 'account' },
  { route: 'profile', label: 'Student Profile', icon: User, group: 'account' },
  { route: 'settings', label: 'Settings', icon: Settings, group: 'account' },
  { route: 'admin', label: 'Admin Dashboard', icon: ShieldCheck, group: 'account', adminOnly: true },
];

const ROUTE_TITLES: Record<PageRoute, string> = {
  landing: 'SCALE MAP',
  auth: 'Sign In',
  onboarding: 'Student Onboarding',
  analysis: 'AI Profile Analysis',
  dashboard: 'Personalized Dashboard',
  'life-map': 'My Life Map',
  'roadmap-details': 'Roadmap Details',
  organizations: 'Explore Organizations',
  'organization-details': 'Organization Details',
  'org-portal': 'Organization Portal',
  courses: 'Course Discovery',
  'learning-workspace': 'Learning Workspace',
  opportunities: 'Opportunities',
  progress: 'Progress Tracking',
  profile: 'Student Profile',
  settings: 'Settings',
  admin: 'Admin Dashboard',
};

export function AppShell({ currentRoute, onNavigate, children }: AppShellProps) {
  const {
    firebaseUser,
    userAccount,
    isAdmin,
    logout,
    resendVerificationEmail,
    reloadVerificationStatus,
  } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [verifMsg, setVerifMsg] = useState<string | null>(null);
  const [verifBusy, setVerifBusy] = useState(false);

  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  const handleResendVerif = async () => {
    setVerifBusy(true);
    setVerifMsg(null);
    try {
      await resendVerificationEmail();
      setVerifMsg('Verification email sent. Check your inbox and click Refresh Status.');
    } catch (err) {
      setVerifMsg(err instanceof Error ? err.message : 'Unable to send verification email.');
    } finally {
      setVerifBusy(false);
    }
  };

  const handleRefreshVerif = async () => {
    setVerifBusy(true);
    setVerifMsg(null);
    try {
      const ok = await reloadVerificationStatus();
      setVerifMsg(
        ok
          ? 'Email verified! Your permissions have been refreshed.'
          : 'Email not yet verified. Open the verification link in your inbox, then click Refresh Status.'
      );
    } catch (err) {
      setVerifMsg(err instanceof Error ? err.message : 'Unable to refresh verification status.');
    } finally {
      setVerifBusy(false);
    }
  };

  const renderNavGroup = (group: NavItem['group'], heading: string) => {
    const items = visibleItems.filter((i) => i.group === group);
    return (
      <div className="space-y-1">
        <div className="px-3 py-1.5 text-[11px] font-medium text-slate-500">
          {heading}
        </div>
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            currentRoute === item.route ||
            (item.route === 'organizations' && currentRoute === 'organization-details');
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => {
                onNavigate(item.route);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-smooth text-left whitespace-nowrap ${
                active
                  ? 'bg-blue-600/15 text-white border border-blue-500/35'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/50 border border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-blue-400' : 'text-slate-400'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    );
  };

  const roleLabel = isAdmin
    ? 'Admin Access'
    : userAccount?.accountType === 'organization'
    ? 'Organization'
    : 'Student';

  return (
    <div className="min-h-screen bg-[#060A16] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r stitch-divider bg-[#080E1F]/95">
        <div className="h-16 px-5 flex items-center justify-between border-b stitch-divider">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="font-display font-bold text-lg tracking-tight text-white whitespace-nowrap shrink-0"
          >
            SCALE MAP
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {renderNavGroup('core', 'Career & Roadmap')}
          {renderNavGroup('discover', 'Discovery & Learning')}
          {renderNavGroup('account', 'Workspace & Controls')}
        </nav>

        <div className="p-4 border-t stitch-divider space-y-3 bg-[#070C1B]">
          <div className="space-y-0.5">
            <div className="text-xs font-medium text-slate-200 truncate">
              {userAccount?.displayName || firebaseUser?.displayName || 'Student'}
            </div>
            <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
              <span className="whitespace-nowrap">{roleLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{firebaseUser?.email}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-300 hover:text-white transition-smooth whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#080E1F] border-r border-slate-800 flex flex-col h-full z-10">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-800">
              <span className="font-display font-bold text-base text-white whitespace-nowrap">
                SCALE MAP
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-slate-400 hover:text-white"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-5">
              {renderNavGroup('core', 'Career & Roadmap')}
              {renderNavGroup('discover', 'Discovery & Learning')}
              {renderNavGroup('account', 'Workspace & Controls')}
            </nav>
            <div className="p-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => void logout()}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-800 text-xs font-medium text-slate-300 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 lg:h-16 px-4 lg:px-8 border-b stitch-divider bg-[#060A16]/90 backdrop-blur flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-800 text-slate-300 hover:text-white"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="text-slate-400 hover:text-slate-200 whitespace-nowrap hidden sm:inline"
              >
                Workspace
              </button>
              <span className="text-slate-600 hidden sm:inline">/</span>
              <h1 className="font-display font-semibold text-white truncate">
                {ROUTE_TITLES[currentRoute]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('organizations')}
              className="hidden sm:inline-flex items-center px-3.5 py-2 rounded-lg border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-200 hover:text-white transition-smooth whitespace-nowrap shrink-0"
            >
              Explore Map
            </button>
            <button
              type="button"
              onClick={() => onNavigate('analysis')}
              className="inline-flex items-center px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white transition-smooth whitespace-nowrap shrink-0"
            >
              AI Analysis
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto space-y-6">
          {firebaseUser && !firebaseUser.emailVerified && (
            <div className="surface-card rounded-2xl p-4 border-amber-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <div className="font-semibold text-amber-300">
                  Email verification pending ({firebaseUser.email})
                </div>
                <p className="text-slate-300">
                  {verifMsg ||
                    'Verify your email address via your inbox link to unlock Admin privileges and publish organization records.'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={verifBusy}
                  onClick={() => void handleResendVerif()}
                  className="px-3 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 font-medium whitespace-nowrap"
                >
                  Resend Email
                </button>
                <button
                  type="button"
                  disabled={verifBusy}
                  onClick={() => void handleRefreshVerif()}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium whitespace-nowrap"
                >
                  Refresh Status
                </button>
              </div>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
