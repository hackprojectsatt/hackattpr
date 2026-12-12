import { ArrowRight, Compass, Globe2, GraduationCap, MapPin } from 'lucide-react';
import type { PageRoute } from '../types/index.ts';

interface LandingPageProps {
  onNavigate: (route: PageRoute) => void;
  isAuthenticated: boolean;
}

const ROADMAP_STAGES = [
  { step: '01', title: 'Current Position', meta: 'Education, skills, hours' },
  { step: '02', title: 'Foundational Skills', meta: 'Targeted gap closure' },
  { step: '03', title: 'First Real Project', meta: 'Scoped to budget' },
  { step: '04', title: 'Community & Incubator', meta: 'Verified local hubs' },
  { step: '05', title: 'Launch & Apply', meta: 'Live opportunities' },
];

export function LandingPage({ onNavigate, isAuthenticated }: LandingPageProps) {
  const primaryCtaRoute: PageRoute = isAuthenticated ? 'dashboard' : 'auth';
  const primaryCtaLabel = isAuthenticated ? 'Open Workspace' : 'Start Your Map';

  return (
    <div className="min-h-screen bg-[#060A16] text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="border-b stitch-divider bg-[#060A16]/90 backdrop-blur sticky top-0 z-40">
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            SCALE MAP
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a
              href="#how-it-works"
              className="hover:text-white transition-smooth whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#capabilities"
              className="hover:text-white transition-smooth whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#organizations"
              className="hover:text-white transition-smooth whitespace-nowrap shrink-0"
            >
              Organizations
            </a>
            <a
              href="#learning"
              className="hover:text-white transition-smooth whitespace-nowrap shrink-0"
            >
              Learning Studio
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(primaryCtaRoute)}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-smooth whitespace-nowrap shrink-0"
            >
              {primaryCtaLabel}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Split Section */}
      <section id="top" className="max-w-[1280px] mx-auto px-6 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-sm font-medium text-blue-400">
              Student Career & Life-Path Discovery Platform
            </p>
            <h1
              className="font-display font-bold tracking-tight text-white leading-[1.08]"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)', textWrap: 'balance' }}
            >
              Discover your direction. Map your future. Take action.
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              Enter your current education, skills, weekly hours, budget, and ambitions. SCALE MAP
              pairs Gemini career analysis with live Google Search research and Google Maps
              organization discovery to build your step-by-step life roadmap.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate(primaryCtaRoute)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition-smooth whitespace-nowrap shrink-0"
              >
                {primaryCtaLabel}
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#how-it-works"
                className="inline-flex items-center px-5 py-3 rounded-lg border border-slate-700 hover:border-slate-500 text-sm font-medium text-slate-200 hover:text-white transition-smooth whitespace-nowrap shrink-0"
              >
                Explore Platform Architecture
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="stitch-panel rounded-2xl overflow-hidden h-full min-h-[380px] flex flex-col justify-between">
              <div className="relative h-60 sm:h-64 bg-[#0B1222]">
                <img
                  src="/src/assets/images/hero_path_topology_1797066783530.jpg"
                  alt="Cartographic visualization of interconnected student career milestones"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0D1528] via-[#060A16]/35 to-transparent" />
                <div className="absolute bottom-4 left-6 right-6">
                  <div className="text-xs text-blue-300 font-medium">
                    Personalized Wayfinding · Live Grounded Research · Local Organizations
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-medium text-slate-200">5-Stage Life Map Architecture</span>
                  <span className="font-mono tabular-nums">Profile → Launch</span>
                </div>
                <div className="divide-y divide-slate-800/70">
                  {ROADMAP_STAGES.map((stage) => (
                    <div
                      key={stage.step}
                      className="py-2 flex items-center justify-between gap-4 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-blue-400 tabular-nums shrink-0">
                          {stage.step}
                        </span>
                        <span className="font-medium text-slate-100 truncate">{stage.title}</span>
                      </div>
                      <span className="text-slate-400 whitespace-nowrap shrink-0">{stage.meta}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Proof & Scope Strip */}
        <div className="mt-14 pt-10 border-t stitch-divider grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-1.5">
            <div className="font-mono text-2xl font-semibold text-white tabular-nums">7 Questions</div>
            <div className="text-sm text-slate-400 leading-relaxed">
              Answered concretely: next step, skills, courses, orgs, locations, opportunities, how to apply
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="font-mono text-2xl font-semibold text-white tabular-nums">Google Search</div>
            <div className="text-sm text-slate-400 leading-relaxed">
              Live grounded research with source links, dates, and unfabricated eligibility
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="font-mono text-2xl font-semibold text-white tabular-nums">Google Maps</div>
            <div className="text-sm text-slate-400 leading-relaxed">
              Interactive map pins, Google Places discovery, and direct navigation links
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="font-mono text-2xl font-semibold text-white tabular-nums">Verified Orgs</div>
            <div className="text-sm text-slate-400 leading-relaxed">
              Role-gated organization portal with admin verification workflow
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Mechanism / How It Works */}
      <section id="how-it-works" className="border-t stitch-divider bg-[#080D1C]/80 py-20">
        <div className="max-w-[1280px] mx-auto px-6 space-y-12">
          <div className="max-w-2xl space-y-3">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white" style={{ textWrap: 'balance' }}>
              From Student Context to Actionable Execution
            </h2>
            <p className="text-slate-300 text-base">
              Generic advice ignores your city, weekly schedule, and budget. SCALE MAP calibrates
              every milestone around your actual constraints.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="surface-card rounded-2xl p-6 space-y-3">
              <div className="text-xs font-mono text-blue-400">01. Profile Calibration</div>
              <h3 className="font-display text-lg font-semibold text-white">
                Structured Student Onboarding
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Capture your age, city, education stage, interests, existing projects, weekly hours,
                and budget in a guided multi-step workflow stored in Firestore.
              </p>
            </div>

            <div className="surface-card rounded-2xl p-6 space-y-3">
              <div className="text-xs font-mono text-violet-400">02. AI Diagnostic</div>
              <h3 className="font-display text-lg font-semibold text-white">
                Gemini Situation & Gap Analysis
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Identify best-fit career directions, prioritized skill gaps, realistic project scopes,
                and short-, medium-, and long-term milestones with explicit rationale.
              </p>
            </div>

            <div className="surface-card rounded-2xl p-6 space-y-3">
              <div className="text-xs font-mono text-blue-400">03. Live Discovery</div>
              <h3 className="font-display text-lg font-semibold text-white">
                Grounded Search & Maps
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Query real incubators, student communities, scholarships, and internships via Google
                Search grounding and locate physical hubs on Google Maps.
              </p>
            </div>

            <div className="surface-card rounded-2xl p-6 space-y-3">
              <div className="text-xs font-mono text-violet-400">04. Daily Execution</div>
              <h3 className="font-display text-lg font-semibold text-white">
                Interactive Life Map & Studio
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Check off milestone tasks, complete interactive lessons and quizzes in the Learning
                Workspace, and submit inquiries to organizations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Asymmetric Capabilities Showcase */}
      <section id="capabilities" className="max-w-[1280px] mx-auto px-6 py-20 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 stitch-panel rounded-2xl p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Compass className="w-4 h-4 text-blue-400" />
                <span>Interactive Life Map</span>
                <span aria-hidden="true">·</span>
                <span>Milestone Tracking</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white" style={{ textWrap: 'balance' }}>
                Visual Career Cartography Built Around Real Milestones
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                Every node on your Life Map connects concrete tasks, target dates, why it fits your
                profile, related courses, and relevant organizations—replacing vague wishlists with
                measurable progress.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t stitch-divider">
              <div>
                <div className="text-xs font-mono text-blue-400">Phase 01</div>
                <div className="text-sm font-semibold text-white mt-1">Current Position</div>
                <div className="text-xs text-slate-400 mt-1">Baseline skills & weekly hours</div>
              </div>
              <div>
                <div className="text-xs font-mono text-violet-400">Phase 02</div>
                <div className="text-sm font-semibold text-white mt-1">Build & Connect</div>
                <div className="text-xs text-slate-400 mt-1">First project & local community</div>
              </div>
              <div>
                <div className="text-xs font-mono text-blue-400">Phase 03</div>
                <div className="text-sm font-semibold text-white mt-1">Apply & Launch</div>
                <div className="text-xs text-slate-400 mt-1">Incubators, grants, internships</div>
              </div>
            </div>
          </div>

          <div
            id="learning"
            className="lg:col-span-5 surface-card rounded-2xl overflow-hidden flex flex-col"
          >
            <div className="h-52 relative bg-slate-900">
              <img
                src="/src/assets/images/learning_studio_workspace_1797066784176.jpg"
                alt="Students collaborating inside an innovation study studio"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D1528] via-transparent to-transparent" />
            </div>
            <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <GraduationCap className="w-4 h-4 text-violet-400" />
                  <span>Learning Workspace</span>
                  <span aria-hidden="true">·</span>
                  <span>Quizzes & Assignments</span>
                </div>
                <h3 className="font-display text-xl font-semibold text-white">
                  Internal Modules & External Course Links
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Follow structured demo modules with lessons, knowledge checks, and assignments, or
                  launch external courses while tracking completion in Firestore.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(primaryCtaRoute)}
                className="inline-flex items-center gap-2 text-sm font-medium text-blue-400 hover:text-blue-300 transition-smooth whitespace-nowrap pt-2"
              >
                Open Learning Workspace
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Organizations & Maps Row */}
        <div
          id="organizations"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
        >
          <div className="lg:col-span-5 surface-card rounded-2xl overflow-hidden flex flex-col">
            <div className="h-52 relative bg-slate-900">
              <img
                src="/src/assets/images/incubator_hub_campus_1797066784986.jpg"
                alt="Contemporary startup incubator and academic research hub atrium"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D1528] via-transparent to-transparent" />
            </div>
            <div className="p-6 space-y-2">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <MapPin className="w-4 h-4 text-blue-400" />
                <span>Google Maps & Places</span>
                <span aria-hidden="true">·</span>
                <span>Verification Gate</span>
              </div>
              <h3 className="font-display text-xl font-semibold text-white">
                Explore Real Hubs Near You
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Search universities, incubators, and training centers by city using Google Places, view
                verified coordinates on an interactive map, and open Google Maps directions.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 stitch-panel rounded-2xl p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Globe2 className="w-4 h-4 text-violet-400" />
                <span>Organization Portal</span>
                <span aria-hidden="true">·</span>
                <span>Admin Moderation</span>
              </div>
              <h3 className="font-display text-2xl font-bold text-white" style={{ textWrap: 'balance' }}>
                For Incubators, Communities, and Student Programs
              </h3>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Organizations can register profiles, publish opportunities and programs, and review
                incoming student applications. All newly registered organizations enter a pending queue
                and are only marked verified after explicit administrator review.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate(primaryCtaRoute)}
                className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-smooth whitespace-nowrap shrink-0"
              >
                {primaryCtaLabel}
              </button>
              <button
                type="button"
                onClick={() => onNavigate(isAuthenticated ? 'org-portal' : 'auth')}
                className="px-5 py-2.5 rounded-lg border border-slate-700 hover:border-slate-500 text-sm font-medium text-slate-200 hover:text-white transition-smooth whitespace-nowrap shrink-0"
              >
                Register an Organization
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t stitch-divider py-10 px-6">
        <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="font-display font-semibold text-slate-200">
            SCALE MAP — Discover your direction. Map your future. Take action.
          </div>
          <div className="flex items-center gap-5">
            <span>Powered by Gemini, Firebase & Google Maps Platform</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
